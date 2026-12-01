import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Segmented } from "@/components/common/segmented";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Note } from "@/lib/db/types";
import { backlinksOf, unlinkedMentionsOf, type LinkWorld } from "@/lib/notes/resolve";
import { buildGraph, type GraphNode } from "@/lib/notes/graph";
import { builtInGraphStyles } from "@/lib/notes/graph-style";
import { extractHeadings } from "@/lib/notes/syntax";
import { cn } from "@/lib/utils";
import { GraphCanvas } from "./graph-canvas";
import type { NoteAuthors } from "./note-author";

type Pane = "backlinks" | "outline";

/** A short excerpt around the first matching link or mention. */
function snippet(body: string, names: string[], linked = false) {
  const alternatives = names
    .filter(Boolean)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const pattern = linked
    ? new RegExp(`\\[\\[(?:[^\\[\\]\\n]+/)?(${alternatives})(?:[#^|][^\\[\\]\\n]*)?\\]\\]`, "iu")
    : new RegExp(`(${alternatives})`, "iu");
  const match = pattern.exec(body);
  if (!match) return body.slice(0, 140).trim();
  const start = Math.max(0, match.index - 48);
  const end = match.index + match[0].length;
  const snippetEnd = Math.min(body.length, end + 78);
  return (
    <>
      {start > 0 ? "…" : ""}
      {body.slice(start, match.index).replace(/\s+/g, " ")}
      <mark className="rounded bg-ice px-0.5 text-on-pad">{match[1]}</mark>
      {body.slice(end, snippetEnd).replace(/\s+/g, " ")}
      {snippetEnd < body.length ? "…" : ""}
    </>
  );
}

/**
 * The note's side panel: the notes that link to it (and those that only
 * mention it, with a button to link them), and its outline.
 */
export function NoteDetails({
  note,
  world,
  onOpen,
  onLinkMention,
  onHeading,
  authors,
  vaultColors,
  onGraphNode,
}: {
  note: Note;
  world: LinkWorld;
  onOpen: (id: string) => void;
  /** Turns a plain mention of the title in another note into a link. */
  onLinkMention: (other: Note) => void;
  onHeading: (offset: number) => void;
  authors: NoteAuthors;
  vaultColors: Record<string, string>;
  onGraphNode: (node: GraphNode) => void;
}) {
  const { t } = useTranslation("notes");
  const [pane, setPane] = useState<Pane>("backlinks");
  const linked = useMemo(() => backlinksOf(note, world), [note, world]);
  const unlinked = useMemo(() => unlinkedMentionsOf(note, world), [note, world]);
  const headings = useMemo(() => extractHeadings(note.body), [note.body]);
  const graph = useMemo(
    () =>
      buildGraph(world, {
        vaults: null,
        showTags: false,
        showOrphans: true,
        showSources: true,
        around: { noteId: note.id, depth: 1 },
      }),
    [note.id, world],
  );
  const names = [note.title, ...note.aliases];

  return (
    <aside aria-label={t("panes.label")} className="flex min-h-0 flex-1 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-4 px-3 pt-1 pb-5 xl:px-4">
          <div className="flex h-48 shrink-0 flex-col overflow-hidden rounded-[1.375rem] bg-pad">
            <GraphCanvas
              {...graph}
              focusId={note.id}
              onOpen={onGraphNode}
              authors={authors}
              vaultColors={vaultColors}
              label={t("panes.localGraph")}
              look={builtInGraphStyles.classic}
              compact
            />
          </div>
          <Segmented<Pane>
            aria-label={t("panes.label")}
            size="sm"
            value={pane}
            onValueChange={setPane}
            className="w-full *:flex-1"
            options={[
              { value: "backlinks", label: t("panes.backlinks") },
              { value: "outline", label: t("panes.outline") },
            ]}
          />
          {pane === "backlinks" ? (
            <>
              <section className="flex flex-col gap-1.5">
                <h3 className="flex items-center justify-between gap-1 text-sm font-semibold">
                  {t("panes.linked")}{" "}
                  <span className="font-mono text-xs font-normal text-muted-foreground">
                    {linked.length}
                  </span>
                </h3>
                {linked.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t("panes.noBacklinks")}</p>
                ) : (
                  linked.map((other) => (
                    <button
                      key={other.id}
                      type="button"
                      onClick={() => onOpen(other.id)}
                      className="flex cursor-pointer flex-col gap-0.5 border-t px-1 py-2 text-start outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="truncate text-sm font-medium">{other.title}</span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {snippet(other.body, names, true)}
                      </span>
                    </button>
                  ))
                )}
              </section>
              <section className="flex flex-col gap-1.5">
                <h3 className="flex items-center justify-between gap-1 text-sm font-semibold">
                  {t("panes.unlinked")}{" "}
                  <span className="font-mono text-xs font-normal text-muted-foreground">
                    {unlinked.length}
                  </span>
                </h3>
                {unlinked.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t("panes.noUnlinked")}</p>
                ) : (
                  unlinked.map((other) => (
                    <div
                      key={other.id}
                      className="flex items-start gap-1 border-t px-1 py-2 hover:bg-accent/60"
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(other.id)}
                        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="truncate text-sm font-medium">{other.title}</span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">
                          {snippet(other.body, names)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLinkMention(other)}
                        className="shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 text-xs text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {t("panes.link")}
                      </button>
                    </div>
                  ))
                )}
              </section>
            </>
          ) : headings.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t("panes.noOutline")}</p>
          ) : (
            <nav className="flex flex-col">
              {headings.map((heading) => (
                <button
                  key={heading.from}
                  type="button"
                  onClick={() => onHeading(heading.from)}
                  style={{ paddingInlineStart: `${(heading.level - 1) * 0.75 + 0.5}rem` }}
                  className={cn(
                    "cursor-pointer truncate rounded-md py-1 pe-2 text-start text-sm outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring",
                    heading.level > 2 && "text-muted-foreground",
                  )}
                >
                  {heading.text}
                </button>
              ))}
            </nav>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
