import { generateText, Output } from "ai";
import { z } from "zod";
import { citedNumbers, splitCitations, toPassageRefs } from "@/lib/grounding/passages";
import { clean, studioSystem, type Generator } from "@/studio/server/shared";
import type { CompareData, CompareOptions } from "./definition";

const schema = z.object({
  title: z.string(),
  summary: z.string(),
  rows: z.array(
    z.object({
      topic: z.string(),
      cells: z.record(z.string(), z.string()),
      verdict: z.enum(["agree", "differ", "conflict", "only-one"]),
    }),
  ),
});

export const generateCompare: Generator<CompareOptions, CompareData> = async ({
  model,
  options,
  abortSignal,
  ...args
}) => {
  const ids = new Set(options.sourceIds);
  const passages = args.passages.filter((passage) => ids.has(passage.sourceId));
  const sources = options.sourceIds.flatMap((id) => {
    const passage = passages.find((item) => item.sourceId === id);
    return passage ? [{ id, title: passage.title }] : [];
  });
  if (sources.length !== options.sourceIds.length)
    throw new Error("Each chosen source needs a passage.");
  const { output } = await generateText({
    model,
    output: Output.object({ schema }),
    system: studioSystem(
      `Compare the chosen sources, one topic or claim per row. Write a short summary paragraph with citations, then 6 to 20 rows. Each cell key must be exactly the source ID. Keep each cell brief and cite its own source's numbered passage as [n]. Use an empty string where a source does not address the topic. Verdicts: agree = same claim, differ = different emphasis or detail, conflict = incompatible claims, only-one = just one source addresses it. Never infer agreement from silence.${options.aspects.trim() ? ` Focus on these aspects: ${options.aspects.trim()}` : ""}`,
      { ...args, passages },
    ),
    prompt: `Compare these sources: ${sources.map((source) => `${source.title} (ID: ${source.id})`).join("; ")}.`,
    abortSignal,
  });
  const byNumber = new Map(passages.map((passage) => [passage.n, passage.sourceId]));
  const citedCell = (value: string, sourceId: string) => {
    const text = splitCitations(value)
      .map((part) =>
        "text" in part
          ? part.text
          : part.cite
              .filter((n) => byNumber.get(n) === sourceId)
              .map((n) => `[${n}]`)
              .join(" "),
      )
      .join("");
    return citedNumbers(text).length ? clean(text) : "";
  };
  const rows = output.rows
    .map((row) => ({
      topic: clean(row.topic),
      cells: Object.fromEntries(
        sources.map((source) => [source.id, citedCell(row.cells[source.id] ?? "", source.id)]),
      ),
      verdict: row.verdict,
    }))
    .filter((row) => row.topic && sources.some((source) => row.cells[source.id]))
    .slice(0, 20);
  if (rows.length < 6) throw new Error("The model returned fewer than six cited comparison rows.");
  return {
    title: clean(output.title) || "Source compare",
    data: { summary: clean(output.summary), sources, rows, passages: toPassageRefs(passages) },
  };
};
