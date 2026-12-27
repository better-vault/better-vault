import { describe, expect, it } from "vitest";
import { sourceReferences } from "./references";
import type { PassageRef } from "./types";

const passage = (n: number, sourceId: string): PassageRef => ({
  n,
  chunkId: `${sourceId}-${n}`,
  sourceId,
  title: sourceId,
  kind: "pdf",
  snippet: "",
});
const passages = [
  passage(1, "book"),
  passage(2, "slides"),
  passage(3, "book"),
  passage(4, "notes"),
];

describe("the sources behind an answer", () => {
  it("keep the numbers the answer uses, one entry per source", () => {
    expect(
      sourceReferences("Net gain of two ATP [3][1], as the slides say [2].", passages).map(
        ({ passage: { title }, numbers }) => [title, numbers],
      ),
    ).toEqual([
      ["book", [1, 3]],
      ["slides", [2]],
    ]);
  });

  it("open at the first passage cited, not the first one given", () => {
    expect(sourceReferences("Only this [3].", passages)[0].passage.chunkId).toBe("book-3");
  });

  it("are every source given, without numbers, when the answer cites none", () => {
    const references = sourceReferences("No citations here.", passages);
    expect(references.map(({ passage: { title } }) => title)).toEqual(["book", "slides", "notes"]);
    expect(references.every(({ numbers }) => numbers.length === 0)).toBe(true);
  });

  it("ignore numbers that point at no passage", () => {
    expect(sourceReferences("Wrong [9], right [4].", passages)).toHaveLength(1);
  });
});
