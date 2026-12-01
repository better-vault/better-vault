import type { ChatMessage } from "@/lib/chat/types";
import { useStoreQuery } from "./live";
import { loadChat } from "./messages";
import { store } from "./store";
import type { Note, Notebook, StudioOutput } from "./types";

/** Something worked on lately: the home page's "Pick up where you left off". */
export type RecentWork = { id: string; title: string; at: number } & (
  | { kind: "chat"; notebook: Notebook; question: string; answer: string }
  | { kind: "note"; note: Note; linked: string[] }
  | { kind: "output"; notebook: Notebook; output: StudioOutput }
  | { kind: "notebook"; notebook: Notebook }
);

/** How many notebooks are looked into, the most recent first. */
const DEPTH = 8;

const said = (message: ChatMessage | undefined) =>
  (message?.parts ?? [])
    .flatMap((part) => (part.type === "text" ? [part.text] : []))
    .join(" ")
    .replace(/\s*\[\d+(?:,\s*\d+)*\]/g, "")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The last chat, note and Studio result among these notebooks and this
 * vault's notes, newest first, then others. Where there are too few, the
 * notebooks themselves.
 */
export async function recentWork(
  notebooks: Notebook[],
  vaultId: string | null,
  count = 3,
): Promise<RecentWork[]> {
  const newest = [...notebooks].sort((a, b) => b.updatedAt - a.updatedAt);
  const everyNote = await store().listNotes();
  const notes = everyNote.filter((note) => !vaultId || note.vaultId === vaultId);
  type Found = { kind: RecentWork["kind"]; at: number; load: () => Promise<RecentWork> };
  const found: Found[] = notes.map((note) => ({
    kind: "note",
    at: note.updatedAt,
    load: async () => ({
      kind: "note",
      id: note.id,
      title: note.title,
      at: note.updatedAt,
      note,
      linked: linkedTitles(note, everyNote),
    }),
  }));

  await Promise.all(
    newest.slice(0, DEPTH).map(async (notebook) => {
      const [[chat], outputs] = await Promise.all([
        store().listConversations(notebook.id),
        store().listOutputs(notebook.id),
      ]);
      if (chat)
        found.push({
          kind: "chat",
          at: chat.updatedAt,
          load: async () => {
            const messages = await loadChat(chat.id);
            const ask = messages.findLastIndex((message) => message.role === "user");
            return {
              kind: "chat",
              id: chat.id,
              title: notebook.title,
              at: chat.updatedAt,
              notebook,
              question: said(messages[ask]),
              answer: said(messages.slice(ask + 1).find((each) => each.role === "assistant")),
            };
          },
        });
      for (const output of outputs)
        if (output.status === "ready")
          found.push({
            kind: "output",
            at: output.updatedAt,
            load: async () => ({
              kind: "output",
              id: output.id,
              title: output.title,
              at: output.updatedAt,
              notebook,
              output,
            }),
          });
    }),
  );

  found.sort((a, b) => b.at - a.at);
  // The last of each kind, then whatever is newest.
  const firsts = found.filter(
    (item, at) => found.findIndex((other) => other.kind === item.kind) === at,
  );
  const chosen = [...firsts, ...found.filter((item) => !firsts.includes(item))]
    .slice(0, count)
    .sort((a, b) => b.at - a.at);
  const work = await Promise.all(chosen.map(({ load }) => load()));
  const shown = new Set(work.flatMap((item) => ("notebook" in item ? [item.notebook.id] : [])));
  for (const notebook of newest) {
    if (work.length >= count) break;
    if (shown.has(notebook.id)) continue;
    work.push({
      kind: "notebook",
      id: notebook.id,
      title: notebook.title,
      at: notebook.updatedAt,
      notebook,
    });
  }
  return work;
}

/** The notes a note links to, and those that link to it. */
function linkedTitles(note: Note, notes: Note[]): string[] {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const out = note.links.flatMap((link) => (link.kind === "note" ? [link.target] : []));
  for (const other of notes)
    if (
      other.id !== note.id &&
      other.links.some((link) => link.kind === "note" && same(link.target, note.title))
    )
      out.push(other.title);
  return out.filter((title, at) => out.findIndex((other) => same(other, title)) === at);
}

/** Live. `undefined` while loading. */
export function useRecentWork(
  notebooks: Notebook[] | undefined,
  vaultId: string | null,
): RecentWork[] | undefined {
  const key = (notebooks ?? []).map((notebook) => notebook.id + notebook.updatedAt).join();
  return useStoreQuery(
    async () => (notebooks ? recentWork(notebooks, vaultId) : undefined),
    [key, vaultId, notebooks === undefined],
    ["conversations", "messages", "outputs", "notes", "notebooks"],
  );
}
