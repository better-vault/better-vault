import { z } from "zod";
import { passageRefSchema } from "@/lib/grounding/passage-schema";
import { csvRow } from "@/studio/csv";
import { defineTool, textBlob, type ExportText } from "@/studio/types";

export const compareOptions = z.object({
  sourceIds: z
    .array(z.string())
    .min(2)
    .max(4)
    .refine((ids) => new Set(ids).size === ids.length),
  aspects: z.string().max(4000),
});

export const compareData = z.object({
  summary: z.string(),
  sources: z.array(z.object({ id: z.string(), title: z.string() })),
  rows: z.array(
    z.object({
      topic: z.string(),
      cells: z.record(z.string(), z.string()),
      verdict: z.enum(["agree", "differ", "conflict", "only-one"]),
    }),
  ),
  passages: z.array(passageRefSchema),
});

export type CompareOptions = z.infer<typeof compareOptions>;
export type CompareData = z.infer<typeof compareData>;

const markdownCell = (value: string) => value.replace(/\|/g, "\\|").replace(/\n/g, " ");
const headings = (data: CompareData, text: ExportText) => [
  text.compare.topic,
  ...data.sources.map((source) => source.title),
  text.compare.verdict,
];
const rowCells = (data: CompareData, text: ExportText) =>
  data.rows.map((row) => [
    row.topic,
    ...data.sources.map((source) => row.cells[source.id] ?? ""),
    text.compare.verdicts[row.verdict],
  ]);

export const compareTool = defineTool({
  id: "compare",
  options: compareOptions,
  defaults: { sourceIds: [], aspects: "" } satisfies CompareOptions,
  data: compareData,
  exports: [
    {
      format: "csv",
      build: async (_title, data, text) =>
        textBlob(
          [csvRow(headings(data, text)), ...rowCells(data, text).map(csvRow)].join("\n"),
          "text/csv",
        ),
    },
    {
      format: "md",
      build: async (title, data, text) =>
        textBlob(
          [
            `# ${title}`,
            "",
            data.summary,
            "",
            `| ${headings(data, text).map(markdownCell).join(" | ")} |`,
            `| ${headings(data, text)
              .map(() => "---")
              .join(" | ")} |`,
            ...rowCells(data, text).map((row) => `| ${row.map(markdownCell).join(" | ")} |`),
            "",
          ].join("\n"),
          "text/markdown",
        ),
    },
  ],
});
