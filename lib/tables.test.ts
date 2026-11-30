import { describe, expect, it } from "vitest";
import { cellNumber, columnKinds, compareCells } from "./tables";

describe("columnKinds", () => {
  it("tells numbers, checks, tags and text apart", () => {
    const rows = [
      ["Glycolysis", "Cytoplasm", "No", "2", "Pyruvate"],
      ["Krebs cycle", "Matrix", "Yes", "1,200", "NADH"],
      ["Oxidation", "Matrix", "Yes", "0", "Acetyl-CoA"],
    ];
    expect(columnKinds(["Stage", "Where", "Oxygen", "ATP", "Makes"], rows)).toEqual([
      "text",
      "tag",
      "check",
      "number",
      "text",
    ]);
  });
  it("treats an empty column as text", () => {
    expect(columnKinds(["A"], [[""], []])).toEqual(["text"]);
  });
});

describe("cellNumber", () => {
  it("reads whole-cell numbers only", () => {
    expect(cellNumber("1,200")).toBe(1200);
    expect(cellNumber("-3.5")).toBe(-3.5);
    expect(cellNumber("40%")).toBe(40);
    expect(cellNumber("about 4")).toBeNull();
  });
});

it("sorts numbers by value", () => {
  expect(["10", "9", "x"].sort((a, b) => compareCells(a, b, "number"))).toEqual(["x", "9", "10"]);
});
