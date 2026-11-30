const entities: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

/** One list item as a short plain line: its first sentence, without Markdown or HTML. */
function line(item: string): string {
  const text = item
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => entities[entity])
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentence = text.match(/^.*?[.:](?=\s|$)/)?.[0].slice(0, -1) ?? text;
  return sentence.length > 90 ? `${sentence.slice(0, 87).trimEnd()}…` : sentence;
}

/**
 * The first few things a release's notes list, as short lines for the update
 * dialog. The notes are Markdown (GitHub's API) or HTML (the desktop updater).
 */
export function highlights(notes: string | null | undefined, count = 3): string[] {
  if (!notes) return [];
  const items = /<li[\s>]/.test(notes)
    ? [...notes.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((match) => match[1])
    : [...notes.matchAll(/^[-*] (.+)$/gm)].map((match) => match[1]);
  return items
    .map(line)
    .filter((each) => each !== "")
    .slice(0, count);
}

/** A download's size, such as "92 MB". */
export function megabytes(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}
