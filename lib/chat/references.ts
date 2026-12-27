import { citedNumbers } from "@/lib/grounding/passages";
import type { PassageRef } from "./types";

/** A notebook source behind an answer, with the numbers the answer cites it by. */
export interface SourceReference {
  /** The passage to open it at: the first one cited, or the first one given. */
  passage: PassageRef;
  /** The answer's own numbers for it, lowest first; none when it was only read. */
  numbers: number[];
}

/**
 * The notebook sources behind an answer, one entry per source: those the text
 * cites, or every one it was given when it cites none.
 */
export function sourceReferences(text: string, passages: readonly PassageRef[]): SourceReference[] {
  const cited = new Set(citedNumbers(text));
  const used = passages.filter((passage) => cited.has(passage.n));
  const bySource = new Map<string, SourceReference>();
  for (const passage of used.length > 0 ? used : passages) {
    const entry = bySource.get(passage.sourceId) ?? { passage, numbers: [] };
    if (cited.has(passage.n)) entry.numbers.push(passage.n);
    bySource.set(passage.sourceId, entry);
  }
  for (const entry of bySource.values()) entry.numbers.sort((a, b) => a - b);
  return [...bySource.values()];
}
