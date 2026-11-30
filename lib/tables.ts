/** How a column of text reads: numbers, yes or no, a few repeated words, or free text. */
export type ColumnKind = "number" | "check" | "tag" | "text";

/** A cell's number, when the whole cell is one ("1,200", "-3.5", "40%"). */
export function cellNumber(value: string): number | null {
  const text = value
    .trim()
    .replace(/%$/, "")
    .replace(/(\d),(?=\d{3}\b)/g, "$1");
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

export const isYes = (value: string) => /^(yes|true)$/i.test(value.trim());
const isCheck = (value: string) => /^(yes|no|true|false)$/i.test(value.trim());

/** Reads each column's kind from its cells. The first column names the rows, so it stays text. */
export function columnKinds(columns: readonly string[], rows: readonly string[][]): ColumnKind[] {
  return columns.map((_, at) => {
    const values = rows.map((row) => row[at] ?? "").filter((value) => value.trim() !== "");
    if (values.length === 0) return "text";
    if (values.every((value) => cellNumber(value) !== null)) return "number";
    if (values.every(isCheck)) return "check";
    const distinct = new Set(values).size;
    const short = values.every((value) => value.length <= 32);
    return at > 0 && short && distinct <= 6 && distinct < values.length ? "tag" : "text";
  });
}

/** Compares two cells of a column; empty cells go last either way. */
export function compareCells(a: string, b: string, kind: ColumnKind): number {
  if (kind === "number") return (cellNumber(a) ?? -Infinity) - (cellNumber(b) ?? -Infinity);
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}
