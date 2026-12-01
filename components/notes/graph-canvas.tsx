import { BookOpen01Icon, File01Icon } from "@hugeicons/core-free-icons";
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/icon";
import { NoteAuthorMark, type NoteAuthors } from "./note-author";
import type { GraphEdge, GraphNode } from "@/lib/notes/graph";
import {
  builtInGraphStyles,
  radialLayout,
  resolveColour,
  type GraphStyle,
} from "@/lib/notes/graph-style";

type SimNode = GraphNode & SimulationNodeDatum;
type SimLink = SimulationLinkDatum<SimNode>;

interface Label {
  text: string;
  font: string;
  size: number;
  opacity: number;
  colour: string;
  rank: number;
  /** Drawn whatever it covers. */
  fixed: boolean;
  x: number;
  y: number;
  align: "center" | "left" | "right";
  baseline: "middle" | "top" | "bottom";
}

interface GraphCanvasProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Colour token names (CSS variables) for each vault id. */
  vaultColors: Record<string, string>;
  /** The open note, drawn with a ring. */
  focusId?: string | null;
  /** Nodes whose label matches the search are lit, the rest faded. */
  highlight?: string;
  onOpen: (node: GraphNode) => void;
  /** Changes whenever the view should be fitted again. */
  fitKey?: number;
  label: string;
  authors: NoteAuthors;
  compact?: boolean;
  /** How the graph is laid out and drawn (Settings → Appearance, or a plugin's). */
  look?: GraphStyle;
}

/** Reads a colour token once per draw, so the graph follows light and dark mode. */
const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || "currentColor";

function nodeRadius(node: GraphNode, focus: string | null | undefined) {
  if (node.id === `note:${focus}`) return 21;
  if (node.createdBy || node.kind === "notebook" || node.kind === "source") return 16;
  if (node.kind === "tag") return 10;
  if (node.kind === "missing") return 7;
  return 6 + Math.min(10, Math.sqrt(node.degree) * 2.4);
}

const FONTS = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
  serif: "ui-serif, Georgia, serif",
} as const;

/** The node a radial graph grows from: the open note, else the most linked one. */
function radialHub(nodes: readonly GraphNode[], focusId: string | null | undefined) {
  const focus = focusId ? nodes.find((node) => node.id === `note:${focusId}`) : undefined;
  if (focus) return focus.id;
  let best: GraphNode | undefined;
  for (const node of nodes) if (!best || node.degree > best.degree) best = node;
  return best?.id;
}

/**
 * The graph drawn on a canvas with a force layout (d3-force), like
 * Obsidian's graph view: drag the background to pan, the wheel to zoom,
 * drag a node to move it; hovering lights a node and its neighbours.
 */
export function GraphCanvas({
  nodes,
  edges,
  vaultColors,
  focusId,
  highlight = "",
  onOpen,
  fitKey = 0,
  label,
  authors,
  compact = false,
  look = builtInGraphStyles.classic,
}: GraphCanvasProps) {
  const radius = (node: GraphNode) => nodeRadius(node, focusId) * look.node.size;
  const marks = useRef(new Map<string, HTMLSpanElement>());
  const tagWidths = useRef(new Map<string, number>());
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    view: { x: 0, y: 0, k: 1 },
    hover: null as SimNode | null,
    dragging: null as SimNode | null,
    panning: null as { x: number; y: number; vx: number; vy: number } | null,
    moved: false,
    sim: null as Simulation<SimNode, SimLink> | null,
    nodes: [] as SimNode[],
    links: [] as SimLink[],
    neighbours: new Map<string, Set<string>>(),
    hubId: null as string | null,
  });
  const props = useRef({ vaultColors, focusId, highlight, onOpen, look });

  // Draws one frame, reading the latest state and props through refs.
  const draw = useRef(() => {});
  const drawFrame = () => {
    const element = canvas.current;
    if (!element) return;
    const context = element.getContext("2d");
    if (!context) return;
    const { view, hover, nodes: simNodes, links, neighbours, hubId } = state.current;
    const { vaultColors: colors, focusId: focus, highlight: query, look: style } = props.current;
    const ratio = window.devicePixelRatio || 1;
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (element.width !== width * ratio || element.height !== height * ratio) {
      element.width = width * ratio;
      element.height = height * ratio;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (style.background) {
      context.fillStyle = resolveColour(style.background, token);
      context.fillRect(0, 0, width, height);
    }
    context.translate(view.x, view.y);
    context.scale(view.k, view.k);

    const lit = hover ? new Set([hover.id, ...(neighbours.get(hover.id) ?? [])]) : null;
    const search = query.trim().toLowerCase();
    const matches = (node: SimNode) => !search || node.label.toLowerCase().includes(search);
    const card = token("card");
    const mutedSurface = token("muted");
    const pad = token("pad");
    const onPad = token("on-pad");
    const linkColour = resolveColour(style.link.color, token);
    const labelColour = compact ? onPad : resolveColour(style.label.color, token);
    const muted = token("muted-foreground");
    const primary = token("primary");
    const foreground = token("foreground");

    context.lineWidth = style.link.width / view.k;
    for (const link of links) {
      const a = link.source as SimNode;
      const b = link.target as SimNode;
      const on = lit && lit.has(a.id) && lit.has(b.id);
      context.strokeStyle = on ? (compact ? onPad : primary) : linkColour;
      context.globalAlpha = on ? 1 : (lit ? 0.25 : search ? 0.4 : 1) * style.link.opacity;
      const [ax, ay, bx, by] = [a.x ?? 0, a.y ?? 0, b.x ?? 0, b.y ?? 0];
      context.beginPath();
      context.moveTo(ax, ay);
      if (style.link.curved) {
        // A branch that leaves its parent outward and bends into the child.
        const hub = simNodes.find((node) => node.id === hubId);
        const [cx, cy] = [hub?.x ?? 0, hub?.y ?? 0];
        const rb = Math.hypot(bx - cx, by - cy);
        const ra = Math.hypot(ax - cx, ay - cy);
        const angle = Math.atan2(by - cy, bx - cx);
        const mid = (ra + rb) / 2;
        context.bezierCurveTo(
          ra < 1 ? cx + Math.cos(angle) * mid * 0.5 : ax + ((ax - cx) / ra) * (mid - ra),
          ra < 1 ? cy + Math.sin(angle) * mid * 0.5 : ay + ((ay - cy) / ra) * (mid - ra),
          cx + Math.cos(angle) * mid,
          cy + Math.sin(angle) * mid,
          bx,
          by,
        );
      } else {
        context.lineTo(bx, by);
      }
      context.stroke();
    }

    const hub = simNodes.find((node) => node.id === hubId);
    const radial = style.layout === "radial";
    tagWidths.current.clear();
    const labels: Label[] = [];

    for (const node of simNodes) {
      const open = node.id === `note:${focus}`;
      const source = node.kind === "source";
      const notebook = node.kind === "notebook";
      const tag = node.kind === "tag";
      const missing = node.kind === "missing";
      const author = !!node.createdBy && !open;
      const faded = (lit && !lit.has(node.id)) || !matches(node);
      const opacity = faded ? 0.23 : 1;
      context.globalAlpha = opacity;
      const colour =
        style.node.color === "vault"
          ? token(colors[node.vaultId ?? ""] ?? "bird")
          : resolveColour(style.node.color, token);
      const [x, y] = [node.x ?? 0, node.y ?? 0];
      const r = radius(node);
      const text = style.label.uppercase ? node.label.toUpperCase() : node.label;
      const fontSize = compact ? 11 : style.label.size;
      context.font = `${open && !compact ? "600 " : ""}${fontSize / view.k}px ${FONTS[style.label.font]}`;

      if (style.node.hubRing && node.id === hubId) {
        context.fillStyle = colour;
        context.globalAlpha = opacity * 0.18;
        context.beginPath();
        context.arc(x, y, r * 1.65, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = opacity * 0.7;
        context.strokeStyle = colour;
        context.lineWidth = 1 / view.k;
        context.beginPath();
        context.arc(x, y, r * 2.2, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = opacity;
      }

      if (open || node === hover) {
        context.fillStyle = pad;
        context.beginPath();
        context.arc(x, y, r + (compact ? 4 : 6) / view.k, 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      if (tag) {
        const half = context.measureText(text).width / 2 + 8 / view.k;
        tagWidths.current.set(node.id, half);
        context.roundRect(x - half, y - r, half * 2, r * 2, Math.min(8 / view.k, r));
      } else if (notebook || source) {
        const half = source ? r * 0.78 : r;
        context.roundRect(x - half, y - r, half * 2, r * 2, r * 0.48);
      } else {
        context.arc(x, y, r, 0, Math.PI * 2);
      }
      context.fillStyle = open
        ? onPad
        : author
          ? card
          : notebook
            ? token("sky")
            : source
              ? token("peach")
              : tag
                ? mutedSurface
                : missing
                  ? compact
                    ? pad
                    : card
                  : colour;
      context.fill();
      if (author || missing || ((source || notebook) && style.node.color !== "vault")) {
        context.strokeStyle = missing ? muted : colour;
        context.lineWidth = (missing ? 1 : 1.8) / view.k;
        if (missing) context.setLineDash([2 / view.k, 2 / view.k]);
        context.stroke();
        context.setLineDash([]);
      }

      const mark = marks.current.get(node.id);
      if (mark) {
        mark.style.transform = `translate(${view.x + x * view.k}px, ${view.y + y * view.k}px) translate(-50%, -50%) scale(${(r * view.k) / 16})`;
        mark.style.opacity = String(opacity);
      }

      const near = open || (lit && lit.has(node.id)) || (search && matches(node));
      if (!tag && !near && !compact && view.k < 0.75) continue;
      const label: Label = {
        text,
        font: context.font,
        size: fontSize / view.k,
        opacity,
        colour: tag || (missing && !compact) ? muted : near && !compact ? foreground : labelColour,
        // The open note, what is pointed at or found, then the most linked.
        rank: (open ? 1e6 : 0) + (near || node === hover ? 1e3 : 0) + node.degree,
        fixed: tag,
        x,
        y,
        align: "center",
        baseline: tag ? "middle" : "top",
      };
      if (tag) {
        // Its name is inside it.
      } else if (compact && hub && node !== hub) {
        const above = y < (hub.y ?? 0);
        const maxWidth = Math.min(106, width / 2) / view.k;
        while (label.text.length > 4 && context.measureText(label.text).width > maxWidth)
          label.text = `${label.text.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
        const half = context.measureText(label.text).width / 2 + 3 / view.k;
        label.x = Math.max(half - view.x / view.k, Math.min(x, (width - view.x) / view.k - half));
        label.y = y + (above ? -1 : 1) * (r + 4 / view.k);
        label.baseline = above ? "bottom" : "top";
      } else if (radial && hub && node !== hub) {
        const angle = Math.atan2(y - (hub.y ?? 0), x - (hub.x ?? 0));
        const gap = r + 5 / view.k;
        label.align = Math.cos(angle) >= 0 ? "left" : "right";
        label.baseline = "middle";
        label.x = x + Math.cos(angle) * gap;
        label.y = y + Math.sin(angle) * gap;
      } else {
        const gap = style.node.hubRing && node.id === hubId ? r * 2.2 : r;
        label.y = y + gap + (open ? 9 : 5) / view.k;
      }
      labels.push(label);
    }

    // A label that would cover a more important one waits until it is pointed at.
    const placed: [number, number, number, number][] = [];
    for (const label of labels.sort((a, b) => b.rank - a.rank)) {
      context.font = label.font;
      const w = context.measureText(label.text).width;
      const left =
        label.align === "center" ? label.x - w / 2 : label.align === "left" ? label.x : label.x - w;
      const top =
        label.baseline === "middle"
          ? label.y - label.size / 2
          : label.baseline === "bottom"
            ? label.y - label.size
            : label.y;
      const box: [number, number, number, number] = [left, top, left + w, top + label.size];
      const covers = placed.some(
        (other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1],
      );
      if (covers && !label.fixed) continue;
      placed.push(box);
      context.globalAlpha = label.opacity;
      context.fillStyle = label.colour;
      context.textAlign = label.align;
      context.textBaseline = label.baseline;
      if (!label.fixed && !style.background) {
        context.strokeStyle = compact ? pad : token("card");
        context.lineWidth = 4 / view.k;
        context.lineJoin = "round";
        context.strokeText(label.text, label.x, label.y);
      }
      context.fillText(label.text, label.x, label.y);
    }
    context.globalAlpha = 1;
  };

  const fit = useRef(() => {});
  const fitView = () => {
    const element = canvas.current;
    const simNodes = state.current.nodes;
    if (!element || simNodes.length === 0) return;
    const xs = simNodes.map((node) => node.x ?? 0);
    const ys = simNodes.map((node) => node.y ?? 0);
    const [minX, maxX, minY, maxY] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
    ];
    const width = element.clientWidth;
    const height = element.clientHeight;
    const k = Math.min(
      compact ? 0.72 : 1.2,
      Math.max(
        0.2,
        Math.min(
          (width - (compact ? 80 : 125)) / (maxX - minX || 1),
          (height - (compact ? 65 : 110)) / (maxY - minY || 1),
        ),
      ),
    );
    state.current.view = {
      k,
      x: width / 2 - ((minX + maxX) / 2) * k,
      y: height / 2 - ((minY + maxY) / 2) * k,
    };
    draw.current();
  };

  // The latest props and drawing functions, for the handlers and the simulation.
  useEffect(() => {
    props.current = { vaultColors, focusId, highlight, onOpen, look };
    draw.current = drawFrame;
    fit.current = fitView;
    draw.current();
  });

  // The simulation: rebuilt when the graph changes, keeping known positions.
  useEffect(() => {
    const previous = new Map(state.current.nodes.map((node) => [node.id, node]));
    const simNodes: SimNode[] = nodes.map((node) => {
      const old = previous.get(node.id);
      return { ...node, x: old?.x, y: old?.y, vx: old?.vx, vy: old?.vy };
    });
    const byId = new Map(simNodes.map((node) => [node.id, node]));
    const links: SimLink[] = edges
      .filter((edge) => byId.has(edge.source) && byId.has(edge.target))
      .map((edge) => ({ source: edge.source, target: edge.target }));
    const neighbours = new Map<string, Set<string>>();
    for (const edge of edges) {
      neighbours.set(edge.source, new Set([...(neighbours.get(edge.source) ?? []), edge.target]));
      neighbours.set(edge.target, new Set([...(neighbours.get(edge.target) ?? []), edge.source]));
    }
    state.current.sim?.stop();
    const radial = compact || look.layout === "radial";
    const hubId = radial ? (radialHub(simNodes, focusId) ?? null) : null;
    let fresh = simNodes.some((node) => node.x === undefined);
    const sim = forceSimulation(simNodes);
    if (radial) {
      // Each node is pulled to its place in the radial tree; dragging still works.
      const places = radialLayout(simNodes, edges, hubId, compact ? 77 : 90 * look.node.size + 40);
      for (const node of simNodes) {
        const place = places.get(node.id);
        if (fresh || node.x === undefined) Object.assign(node, { x: place?.x, y: place?.y });
      }
      fresh = true;
      sim
        .force("x", forceX<SimNode>((node) => places.get(node.id)?.x ?? 0).strength(0.6))
        .force("y", forceY<SimNode>((node) => places.get(node.id)?.y ?? 0).strength(0.6))
        .force(
          "collide",
          forceCollide<SimNode>().radius((node) => radius(node) + 2),
        )
        .alpha(0.6);
    } else {
      sim
        .force(
          "link",
          forceLink<SimNode, SimLink>(links)
            .id((node) => node.id)
            .distance(140)
            .strength(0.6),
        )
        .force("charge", forceManyBody().strength(-620))
        .force("center", forceCenter(0, 0).strength(0.05))
        .force(
          "collide",
          forceCollide<SimNode>().radius((node) => radius(node) + 26),
        )
        .alpha(fresh ? 1 : 0.3);
    }
    if (radial)
      sim.force(
        "link-ids",
        forceLink<SimNode, SimLink>(links)
          .id((node) => node.id)
          .strength(0),
      );
    sim.on("tick", () => draw.current());
    let fitted = false;
    sim.on("end", () => {
      if (!fitted && fresh) fit.current();
      fitted = true;
    });
    Object.assign(state.current, {
      sim,
      nodes: simNodes,
      hover: null,
      links,
      neighbours,
      hubId: hubId ?? radialHub(simNodes, focusId),
    });
    const initialFit = fresh ? setTimeout(() => fit.current(), 350) : undefined;
    return () => {
      clearTimeout(initialFit);
      sim.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt on the layout, not every style tweak
  }, [nodes, edges, look.layout, look.node.size, focusId, compact]);

  useEffect(() => {
    fit.current();
  }, [fitKey]);

  // Redraw on resize and on theme changes (the tokens change on <html>).
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const resize = new ResizeObserver(() => draw.current());
    resize.observe(element);
    const theme = new MutationObserver(() => draw.current());
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-accent", "style"],
    });
    return () => {
      resize.disconnect();
      theme.disconnect();
    };
  }, []);

  const toGraph = (clientX: number, clientY: number) => {
    const box = canvas.current!.getBoundingClientRect();
    const { view } = state.current;
    return { x: (clientX - box.left - view.x) / view.k, y: (clientY - box.top - view.y) / view.k };
  };
  const nodeAt = (clientX: number, clientY: number) => {
    const point = toGraph(clientX, clientY);
    let best: SimNode | null = null;
    let bestDistance = Infinity;
    for (const node of state.current.nodes) {
      const d = Math.hypot((node.x ?? 0) - point.x, (node.y ?? 0) - point.y);
      const tagWidth = tagWidths.current.get(node.id);
      const hit = tagWidth
        ? Math.abs(point.x - (node.x ?? 0)) <= tagWidth &&
          Math.abs(point.y - (node.y ?? 0)) <= radius(node)
        : d < radius(node) + 6 / state.current.view.k;
      if (hit && d < bestDistance) {
        best = node;
        bestDistance = d;
      }
    }
    return best;
  };

  return (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className="size-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          const node = nodeAt(event.clientX, event.clientY);
          state.current.moved = false;
          if (node) {
            state.current.dragging = node;
            node.fx = node.x;
            node.fy = node.y;
            state.current.sim?.alphaTarget(0.2).restart();
          } else {
            const { view } = state.current;
            state.current.panning = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y };
          }
        }}
        onPointerMove={(event) => {
          const current = state.current;
          if (current.dragging) {
            const point = toGraph(event.clientX, event.clientY);
            current.dragging.fx = point.x;
            current.dragging.fy = point.y;
            current.moved = true;
            return;
          }
          if (current.panning) {
            current.view.x = current.panning.vx + event.clientX - current.panning.x;
            current.view.y = current.panning.vy + event.clientY - current.panning.y;
            current.moved = true;
            draw.current();
            return;
          }
          const hover = nodeAt(event.clientX, event.clientY);
          if (hover !== current.hover) {
            current.hover = hover;
            event.currentTarget.style.cursor = hover ? "pointer" : "";
            draw.current();
          }
        }}
        onPointerUp={() => {
          const current = state.current;
          if (current.dragging) {
            const node = current.dragging;
            node.fx = null;
            node.fy = null;
            current.sim?.alphaTarget(0);
            if (!current.moved) props.current.onOpen(node);
          }
          current.dragging = null;
          current.panning = null;
        }}
        onPointerCancel={() => {
          const current = state.current;
          if (current.dragging) {
            current.dragging.fx = null;
            current.dragging.fy = null;
            current.sim?.alphaTarget(0);
          }
          current.dragging = null;
          current.panning = null;
        }}
        onPointerLeave={() => {
          state.current.hover = null;
          draw.current();
        }}
        onWheel={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const { view } = state.current;
          const k = Math.min(4, Math.max(0.15, view.k * Math.exp(-event.deltaY * 0.0015)));
          const px = event.clientX - box.left;
          const py = event.clientY - box.top;
          state.current.view = {
            k,
            x: px - ((px - view.x) / view.k) * k,
            y: py - ((py - view.y) / view.k) * k,
          };
          draw.current();
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {nodes.map((node) => {
          const author = node.id !== `note:${focusId}` ? node.createdBy : undefined;
          const icon =
            node.kind === "notebook" ? BookOpen01Icon : node.kind === "source" ? File01Icon : null;
          if (!author && !icon) return null;
          return (
            <span
              key={node.id}
              ref={(element) => {
                if (element) marks.current.set(node.id, element);
                else marks.current.delete(node.id);
              }}
              className={
                author
                  ? "absolute top-0 left-0 text-foreground"
                  : "absolute top-0 left-0 text-on-pad"
              }
              style={{ opacity: 0 }}
            >
              {author ? (
                <NoteAuthorMark id={author} authors={authors} size={20} />
              ) : icon ? (
                <Icon icon={icon} size={17} />
              ) : null}
            </span>
          );
        })}
      </div>
    </div>
  );
}
