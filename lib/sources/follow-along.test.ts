import { describe, expect, it } from "vitest";
import { isSpoken, paragraphStarts, splitPhrases, timeParagraphs } from "./follow-along";

const transcript =
  "[0:00] Hello and welcome. Today we look at cells.\n\n[0:30] Cells make energy in the mitochondria.\n\n[1:00] The end.";

describe("paragraphStarts", () => {
  it("reads every mark in order", () => {
    expect(paragraphStarts(transcript)).toEqual([0, 30, 60]);
  });

  it("reads hour marks", () => {
    expect(paragraphStarts("[1:02:03] Late.")).toEqual([3723]);
  });
});

describe("splitPhrases", () => {
  it("cuts at sentence ends and keeps every character", () => {
    const text = "Hello and welcome. Today we look at cells.";
    const phrases = splitPhrases(text);
    expect(phrases).toEqual(["Hello and welcome. ", "Today we look at cells."]);
    expect(phrases.join("")).toBe(text);
  });

  it("cuts long runs without punctuation every few words", () => {
    const text = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
    const phrases = splitPhrases(text);
    expect(phrases.length).toBe(3);
    expect(phrases.join("")).toBe(text);
  });

  it("folds a short tail into the phrase before it", () => {
    const text = Array.from({ length: 14 }, (_, i) => `w${i}`).join(" ");
    expect(splitPhrases(text)).toEqual([text]);
  });
});

describe("timeParagraphs", () => {
  const starts = paragraphStarts(transcript);

  it("shares a paragraph's time between its phrases by length", () => {
    const [first] = timeParagraphs(transcript, starts);
    expect(first.mark).toBe("0:00");
    expect(first.phrases[0].start).toBe(0);
    expect(first.phrases.at(-1)?.end).toBeCloseTo(30);
    expect(first.phrases[0].end).toBe(first.phrases[1].start);
    expect(first.phrases[0].end).toBeLessThan(first.phrases[1].end - first.phrases[1].start);
  });

  it("ends a passage's last paragraph at the next passage's first mark", () => {
    const [only] = timeParagraphs("[0:30] Cells make energy in the mitochondria.", starts);
    expect(only.phrases.at(-1)?.end).toBeCloseTo(60);
  });

  it("estimates the end of the last paragraph from its length", () => {
    const last = timeParagraphs(transcript, starts).at(-1);
    expect(last?.phrases[0].end).toBeGreaterThan(60);
  });

  it("leaves a paragraph without a mark untimed", () => {
    const [untimed] = timeParagraphs("No mark here.", starts);
    expect(untimed).toMatchObject({ start: null, phrases: [], text: "No mark here." });
  });

  it("tells which phrase is spoken", () => {
    const [first] = timeParagraphs(transcript, starts);
    expect(isSpoken(first.phrases[0], 1)).toBe(true);
    expect(isSpoken(first.phrases[1], 1)).toBe(false);
    expect(isSpoken(first.phrases[0], null)).toBe(false);
  });
});
