import { generateText } from "ai";
import { toPassageRefs } from "@/lib/grounding/passages";
import { studioSystem, type Generator } from "@/studio/server/shared";
import type { ReportData, ReportOptions } from "./definition";

export const reportTasks: Record<Exclude<ReportOptions["template"], "custom">, string> = {
  briefing: `Write a briefing document for someone who needs to understand the sources quickly.
Structure:
- Open with a short paragraph on what the sources are about and why it matters.
- "## Key takeaways": 4 to 7 bullets, each a full sentence with its key term in **bold**.
- One "##" section per main theme, with "###" sub-sections where useful: the important facts, figures, names and examples, and short direct quotes as "> " blockquotes.
- "## Summary": a closing paragraph.`,
  "study-guide": `Write a study guide that helps a student learn the material.
Structure:
- Open with an engaging introduction (a question or a striking fact from the sources), then "**Learning objectives:**" as 3 to 5 bullets that start with a verb in bold, such as "**Define** …".
- "## Key concepts": each concept under a "###" heading, with a clear explanation and an example from the sources.
- "## Short-answer quiz": 8 to 10 numbered questions.
- "## Answer key": the answers, numbered the same way.
- "## Essay questions": 4 or 5 questions, without answers.
- "## Glossary": a Markdown table with the columns Term and Definition.`,
  "blog-post": `Write an engaging blog post for a general audience.
Structure:
- A catchy title, and a hook in the first paragraph.
- "##" sections with concrete takeaways, short paragraphs and lists where they help.
- One or two striking quotes as "> " blockquotes.
- A short conclusion with a takeaway for the reader.`,
  faq: `Write a FAQ: the questions a reader new to the sources would ask, answered from them.
Structure:
- Open with one short paragraph on what the sources cover.
- Group the questions by theme, each group under a "##" heading, from the basics to the details.
- Each question is a "###" heading phrased as the reader would ask it, ending with "?". Its answer comes first in one direct sentence, then any detail, an example or a short list.
- 10 to 20 questions in all; never invent a question the sources can't answer.`,
  timeline: `Write a timeline of the events, steps or developments in the sources, in the order they happened.
Structure:
- Open with one short paragraph on the period and what changes across it.
- One "##" section per period or phase, in chronological order, each with a short line on what defines it.
- Under each, the entries as a list: "- **Date or step** — what happened and why it matters." Use the dates exactly as the sources give them; when a source gives no date, keep the order and say "Undated".
- "## Key turning points": 3 to 5 bullets on the moments that changed the course of events, and why.
- "## People and terms": a Markdown table with the columns Name and Role or meaning, when the sources name people, groups or terms.`,
};

const LENGTH: Record<ReportOptions["length"], string> = {
  short: "Keep it short: about 500 to 800 words.",
  standard: "Aim for about 1,200 to 1,800 words.",
  long: "Be thorough: about 2,500 to 3,500 words, covering every important point in the sources.",
};

const FORMAT = `Write in Markdown. Start with a level-1 heading that names the document ("# Title"). Use "##" for sections and "###" for sub-sections, **bold** for key terms and figures, and lists or tables where they make things clearer. After each sentence that uses a passage, cite it with its number in square brackets, like [3].`;

/** Splits "# Title" off the top of the text. */
export function splitTitle(markdown: string, fallback: string): { title: string; body: string } {
  const text = markdown.replace(/^\s*```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/, "$1").trim();
  const match = text.match(/^#\s+(.+?)\s*#*\s*(?:\n|$)/);
  if (!match) return { title: fallback, body: text };
  return {
    title: match[1].replace(/\[\d+\]/g, "").trim() || fallback,
    body: text.slice(match[0].length).trim(),
  };
}

export const generateReport: Generator<ReportOptions, ReportData> = async ({
  model,
  options,
  abortSignal,
  ...args
}) => {
  const task =
    options.template === "custom"
      ? `Write the document the user describes:\n"""${options.instructions.trim() || "A clear overview of the sources."}"""\nUnless they ask for something else, give it sections with "##" headings and end with a short summary.`
      : reportTasks[options.template];
  const { text } = await generateText({
    model,
    system: studioSystem(`${task}\n\n${LENGTH[options.length]}\n\n${FORMAT}`, args),
    prompt: "Write the document now.",
    abortSignal,
  });
  const { title, body } = splitTitle(text, "Report");
  return { title, data: { markdown: body, passages: toPassageRefs(args.passages) } };
};
