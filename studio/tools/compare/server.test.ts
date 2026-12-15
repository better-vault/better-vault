import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateText } from "ai";
import type { Passage } from "@/lib/grounding/passages";
import { generateCompare } from "./server";

vi.mock("ai", () => ({
  generateText: vi.fn(),
  Output: { object: vi.fn(() => ({})) },
}));

const passage = (n: number, sourceId: string): Passage => ({
  n,
  sourceId,
  chunkId: `chunk-${n}`,
  title: `Source ${sourceId}`,
  kind: "text",
  text: `Fact ${n}`,
});
const rows = Array.from({ length: 22 }, (_, at) => ({
  topic: `Topic ${at}`,
  cells: { a: `Claim [1]`, b: `Related [2]` },
  verdict: "agree" as const,
}));
const args = {
  model: {} as Parameters<typeof generateCompare>[0]["model"],
  options: { sourceIds: ["a", "b"], aspects: "" },
  language: "auto",
  focus: "",
  passages: [passage(1, "a"), passage(2, "b"), passage(3, "outside")],
};

describe("generateCompare", () => {
  beforeEach(() => vi.clearAllMocks());

  it("filters passages before prompting and saving, and caps cited rows at twenty", async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: { title: "Comparison", summary: "Overview [1]", rows },
    } as never);
    const result = await generateCompare(args);
    expect(result.data.rows).toHaveLength(20);
    expect(result.data.passages.map((item) => item.sourceId)).toEqual(["a", "b"]);
    const call = vi.mocked(generateText).mock.calls[0][0];
    expect(call.system).toContain('source="Source a"');
    expect(call.system).not.toContain('source="Source outside"');
  });

  it("drops uncited rows and rejects fewer than six cited rows", async () => {
    vi.mocked(generateText).mockResolvedValue({
      output: {
        title: "Comparison",
        summary: "Overview",
        rows: [
          ...rows.slice(0, 5),
          { topic: "No evidence", cells: { a: "Unsupported", b: "" }, verdict: "only-one" },
          { topic: "Wrong source", cells: { a: "Claim [3]", b: "" }, verdict: "only-one" },
        ],
      },
    } as never);
    await expect(generateCompare(args)).rejects.toThrow("fewer than six cited");
  });
});
