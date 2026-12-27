import { describe, expect, it } from "vitest";
import type { ChatMessage } from "@/lib/chat/types";
import { eventSpan, lineCount, readTotals, turnBlocks, type ToolPart } from "./turn";

type Parts = ChatMessage["parts"];
let id = 0;
const tool = (name: string, state = "output-available", output: unknown = {}, input = {}) =>
  ({
    type: `tool-${name}`,
    toolCallId: `call-${++id}`,
    state,
    input,
    output,
  }) as unknown as ToolPart;
const text = (value: string) => ({ type: "text", text: value }) as Parts[number];
const shape = (parts: Parts, answering?: Set<string>) =>
  turnBlocks(parts, answering).map((block) =>
    "parts" in block ? `${block.kind}:${block.parts.length}` : block.kind,
  );

describe("a bot's turn", () => {
  it("puts what was read between two texts on one line", () => {
    expect(
      shape([
        tool("search_sources"),
        { type: "step-start" } as Parts[number],
        tool("read_note"),
        text("Found it."),
        tool("read_source"),
      ]),
    ).toEqual(["steps:2", "text", "steps:1"]);
  });

  it("joins waiting changes of one kind, and keeps others apart", () => {
    const events = [1, 2, 3].map(() => tool("add_calendar_event", "input-available"));
    expect(shape([tool("create_note", "input-available"), ...events])).toEqual([
      "part",
      "requests:3",
    ]);
  });

  it("takes a change out of the group once it is answered", () => {
    const waiting = tool("create_note", "input-available");
    const answered = tool("create_note", "input-available");
    expect(shape([waiting, answered], new Set([answered.toolCallId]))).toEqual(["part", "part"]);
    expect(shape([tool("create_note", "output-available"), waiting])).toEqual(["part", "part"]);
  });

  it("never joins files or tasks for other bots", () => {
    expect(
      shape([
        tool("create_file", "input-available"),
        tool("create_file", "input-available"),
        tool("ask_bot"),
      ]),
    ).toEqual(["part", "part", "part"]);
  });

  it("counts each source and note once, and skips what failed", () => {
    expect(
      readTotals([
        tool("search_sources", "output-available", [{ sourceId: "a" }, { sourceId: "b" }]),
        tool("read_source", "output-available", { id: "a" }),
        tool("read_note", "output-available", { id: "n" }),
        tool("read_note", "output-available", { error: "No such note." }),
        tool("list_notebooks", "output-available", []),
      ]),
    ).toEqual({ sources: 2, notes: 1, skills: 0 });
  });
});

describe("an event a bot asks to add", () => {
  it("lasts an hour when no end is given", () => {
    const span = eventSpan({ start: "2026-12-31T14:00" });
    expect(span?.to.getTime()).toBe(new Date(2026, 11, 31, 15).getTime());
    expect(span?.allDay).toBe(false);
  });

  it("can take days", () => {
    const span = eventSpan({ start: "2026-12-31", end: "2027-01-02" });
    expect(span).toEqual({
      from: new Date(2026, 11, 31),
      to: new Date(2027, 0, 2),
      allDay: true,
    });
  });

  it("is null when the day can't be read", () => {
    expect(eventSpan({ start: "next Friday" })).toBeNull();
    expect(eventSpan({})).toBeNull();
  });
});

it("counts the lines of a text without the blank ones", () => {
  expect(lineCount("one\n\n two\n   \nthree\n")).toBe(3);
});
