import { generateText } from "ai";
import { toPassageRefs } from "@/lib/grounding/passages";
import { studioSystem, type Generator } from "@/studio/server/shared";
import type { ArtifactData, ArtifactOptions } from "./definition";

const KINDS: Record<Exclude<ArtifactOptions["kind"], "custom">, string> = {
  explainer:
    "Build an explorable explainer: the key idea of the sources taught step by step, with controls (sliders, toggles, steps or tabs) that let the reader change something and see what happens.",
  simulator:
    "Build a small simulator or calculator of a process, model or formula in the sources: inputs the reader can change, and outputs, a chart or an animation that follow them live.",
  practice:
    "Build an interactive practice activity on the sources: a matching game, a sorting or ordering exercise, fill-in-the-blanks or a scenario with choices, with feedback on each answer and a score.",
};

const RULES = `Write one complete, self-contained HTML document, starting with <!doctype html>, with a <title>.
- Put all CSS in one <style> and all JavaScript in <script> elements in the page. Use plain JavaScript; no libraries, no imports, no modules.
- The page runs in a sandbox with no network: never load anything from a URL (no <script src>, <link>, web fonts, images from servers or fetch). Draw pictures with inline SVG or <canvas>.
- Colours: use these CSS variables, which the app sets to its light or dark theme: var(--background), var(--foreground), var(--card), var(--muted), var(--muted-foreground), var(--border), var(--primary), var(--primary-foreground), var(--chart-1) to var(--chart-5), var(--success), var(--warning), var(--destructive). Do not define them yourself. Use font-family: inherit.
- Make it work at any width from 360px up, and with the keyboard. Label every control.
- Show the facts the page relies on as short text in the page, each followed by its passage number in square brackets, like [3].
- Reply with the HTML only, no explanation.`;

/** Takes the HTML document out of the model's reply, without a code fence around it. */
export function extractHtml(text: string): string {
  const fenced = text.match(/```(?:html)?\s*\n([\s\S]*?)\n```/i);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.search(/<!doctype html|<html[\s>]/i);
  return start > 0 ? body.slice(start) : body;
}

/** What is wrong with a page for the sandbox, or null. */
export function pageProblem(html: string): string | null {
  if (!/<html[\s>]/i.test(html) || !/<\/html>/i.test(html))
    return "The reply is not one complete HTML document from <!doctype html> to </html>.";
  const external = html.match(
    /<(?:script|link|img|iframe|source|video|audio)\b[^>]*\s(?:src|href)\s*=\s*["']?(?:https?:)?\/\//i,
  );
  if (external) return `The page loads something from the network (${external[0].slice(0, 80)}).`;
  if (/@import\s+url|url\(\s*["']?(?:https?:)?\/\//i.test(html))
    return "The page's CSS loads something from the network.";
  return null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };

/** The page's <title>, as plain text, or the fallback. */
export function pageTitle(html: string, fallback: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const clean = title
    ?.replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, name: string) => ENTITIES[name])
    .replace(/\s+/g, " ")
    .trim();
  return clean || fallback;
}

export const generateArtifact: Generator<ArtifactOptions, ArtifactData> = async ({
  model,
  options,
  abortSignal,
  ...args
}) => {
  const ask = options.instructions.trim();
  const task =
    options.kind === "custom"
      ? `Build the interactive page the user describes:\n"""${ask || "An interactive overview of the sources."}"""`
      : `${KINDS[options.kind]}${ask ? `\nThe user adds:\n"""${ask}"""` : ""}`;
  const system = studioSystem(`${task}\n\n${RULES}`, args);

  const first = await generateText({
    model,
    system,
    prompt: "Write the page now.",
    abortSignal,
  });
  let html = extractHtml(first.text);
  let problem = pageProblem(html);
  if (problem) {
    // One repair round, as the other tools do.
    const repaired = await generateText({
      model,
      system,
      messages: [
        { role: "user", content: "Write the page now." },
        { role: "assistant", content: first.text },
        {
          role: "user",
          content: `${problem} Write the whole page again, fixing that and keeping everything else.`,
        },
      ],
      abortSignal,
    });
    html = extractHtml(repaired.text);
    problem = pageProblem(html);
  }
  if (problem) throw new Error(problem);
  return {
    title: pageTitle(html, "Artifact"),
    data: { html, passages: toPassageRefs(args.passages) },
  };
};
