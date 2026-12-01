import type { Look } from "@/lib/bot/look";
import { pointerPosition, prefersReducedMotion, subscribe, wake } from "./clock";
import { paint as paintParts, plain as plainParts, ramps, type Place } from "./parts";
import { frame, moment, NECK, parts, rest, type Mood } from "./pose";

/**
 * Draws the character into a canvas from the parts in public/art/bots and
 * keeps it moving: it breathes, blinks, and its eyes follow the pointer. A part
 * is coloured once per colour and kept; a canvas off screen is not drawn.
 */
export interface CharacterOptions {
  look: Look;
  size: number;
  /** Only the part where this slot's item is worn. */
  close?: "head" | "face" | "neck";
  mood?: Mood;
  followPointer?: boolean;
  /** One drawing at rest, never animated (tiles, thumbnails). */
  still?: boolean;
}

export interface MountedCharacter {
  update(options: CharacterOptions): void;
  destroy(): void;
}

type Sheet = "plain" | "paint";
const sheets: Partial<Record<Sheet, HTMLImageElement>> = {};
const waiting = new Set<() => void>();
let loading = false;

function load() {
  if (loading) return;
  loading = true;
  for (const name of ["plain", "paint"] as const) {
    const image = new Image();
    image.onload = () => {
      sheets[name] = image;
      if (sheets.plain && sheets.paint) waiting.forEach((draw) => draw());
    };
    // Tried again with the next bot; until then its name is beside it.
    image.onerror = () => (loading = false);
    image.src = `/art/bots/${name}.webp`;
  }
}

const ramp = new Map<string, Uint8ClampedArray>();
/** A colour's 256 shades. What hangs from the neck is a deeper shade; on dark pages graphite is lifted. */
function shades(color: string, deep: boolean, lifted: boolean): Uint8ClampedArray {
  const key = `${color}|${deep}|${lifted}`;
  const kept = ramp.get(key);
  if (kept) return kept;
  const steps = (ramps[color] ?? ramps["chart-3"])
    .split(" ")
    .map((hex) => [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)));
  const dark = color === "chart-1";
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const at = (i / 255) * (steps.length - 1);
    const from = Math.min(Math.floor(at), steps.length - 2);
    for (let c = 0; c < 3; c++) {
      let value = steps[from][c] + (steps[from + 1][c] - steps[from][c]) * (at - from);
      if (deep) value = dark ? value * 0.6 + 70 : value * 0.72;
      if (dark && lifted) value += 46;
      out[i * 3 + c] = value;
    }
  }
  ramp.set(key, out);
  return out;
}

const surface = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: true });
};

const coloured = new Map<string, HTMLCanvasElement>();
/** A painted part in a colour. */
function colour(name: string, place: Place, color: string, lifted: boolean) {
  const key = `${name}|${color}|${lifted}`;
  const kept = coloured.get(key);
  if (kept) return kept;
  const [x, y, width, height] = place;
  const context = surface(width, height);
  if (!context || !sheets.paint) return null;
  context.drawImage(sheets.paint, x, y, width, height, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const table = shades(color, name.startsWith("neck-"), lifted);
  const dim = name.startsWith("eyes-") ? 0.8 : 1;
  for (let i = 0; i < image.data.length; i += 4) {
    if (image.data[i + 3] === 0) continue;
    const at = Math.round(image.data[i] * dim) * 3;
    image.data[i] = table[at];
    image.data[i + 1] = table[at + 1];
    image.data[i + 2] = table[at + 2];
  }
  context.putImageData(image, 0, 0);
  coloured.set(key, context.canvas);
  return context.canvas;
}

function drawPart(
  context: CanvasRenderingContext2D,
  name: string,
  color: string,
  lifted: boolean,
  dx = 0,
  dy = 0,
) {
  const own = plainParts[name];
  if (own && sheets.plain) {
    const [x, y, width, height, left, top] = own;
    context.drawImage(sheets.plain, x, y, width, height, left + dx, top + dy, width, height);
  }
  const painted = paintParts[name];
  if (!painted) return;
  const image = colour(name, painted, color, lifted);
  if (image) context.drawImage(image, painted[4] + dx, painted[5] + dy);
}

let seeds = 0;

export function mountCharacter(
  canvas: HTMLCanvasElement,
  initial: CharacterOptions,
): MountedCharacter {
  let options = initial;
  let visible = typeof IntersectionObserver === "undefined";
  let gaze = { x: 0, y: 0 };
  let seen = false;
  const seed = (seeds++ * 1.37) % 4.6;
  const context = canvas.getContext("2d");

  const draw = (time: number | null) => {
    if (!context || !sheets.plain || !sheets.paint) return;
    seen = true;
    const { look, size, mood = "idle" } = options;
    const now = time === null ? rest(mood) : moment(mood, time, seed);
    const lifted =
      document.documentElement.classList.contains("dark") && !canvas.closest(".theme-light");
    const pixels = Math.round(size * (window.devicePixelRatio || 1));
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    const { x, y, size: side } = frame(look, size, options.close);
    const scale = pixels / side;
    const list = parts(look, mood, now.blink);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, pixels, pixels);
    context.imageSmoothingQuality = "high";
    context.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    for (const name of list.body) drawPart(context, name, look.color, lifted);
    context.save();
    context.translate(NECK.x + now.dx, NECK.y + now.dy);
    context.rotate((now.lean * Math.PI) / 180);
    context.translate(-NECK.x, -NECK.y);
    for (const name of list.head)
      if (name.startsWith("eyes-")) drawPart(context, name, look.color, lifted, gaze.x, gaze.y);
      else drawPart(context, name, look.color, lifted);
    context.restore();
    for (const name of list.front) drawPart(context, name, look.color, lifted);
  };

  const moving = () => visible && !options.still && !prefersReducedMotion();

  const follow = (dt: number) => {
    const pointer = options.followPointer ? pointerPosition() : null;
    let x = 0;
    let y = 0;
    if (pointer) {
      const box = canvas.getBoundingClientRect();
      x = pointer.x - (box.left + box.width / 2);
      y = pointer.y - (box.top + box.height / 2);
      const far = Math.hypot(x, y) || 1;
      const reach = Math.min(1, far / 160) * 5;
      x = (x / far) * reach;
      y = (y / far) * reach;
    }
    const ease = Math.min(1, dt * 8);
    gaze = { x: gaze.x + (x - gaze.x) * ease, y: gaze.y + (y - gaze.y) * ease };
  };

  const stop = subscribe((time, dt) => {
    if (!moving()) return false;
    follow(dt);
    draw(time);
    return true;
  });
  const redraw = () => {
    if (!moving() || !seen) draw(null);
    wake();
  };

  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          redraw();
        });
  observer?.observe(canvas);
  // Light and dark lift graphite differently.
  const theme = new MutationObserver(redraw);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  waiting.add(redraw);
  load();
  redraw();

  return {
    update(next) {
      options = next;
      redraw();
    },
    destroy() {
      stop();
      waiting.delete(redraw);
      observer?.disconnect();
      theme.disconnect();
    },
  };
}
