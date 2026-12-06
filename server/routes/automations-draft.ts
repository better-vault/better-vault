import { generateText, Output } from "ai";
import { z } from "zod";
import { describeError } from "@/lib/ai/errors";
import { createLanguageModel } from "@/lib/ai/providers";
import { credentialsSchema, effortSchema, modelRefSchema } from "@/lib/ai/request";
import { automationDraftSchema } from "@/lib/automations/draft";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(2000),
  /** The person's notebooks, so a request can name one. Titles only, never their content. */
  notebooks: z.array(z.object({ id: z.string().max(100), title: z.string().max(300) })).max(500),
  model: modelRefSchema,
  credentials: credentialsSchema,
  effort: effortSchema,
});

const system = `You set up automations in better-vault, a notebook app. An automation makes something on its own from the sources in a person's notebooks.

It starts in one of three ways: at a time on some days of the week (schedule), when a source is added to a notebook (source), or some days before a calendar entry (calendar). It then makes one thing with a Studio tool: quiz, flashcards, report (a written briefing, which can also be kept as a note), audio-overview (two hosts talking), mind-map, data-table, slide-deck, infographic or anatomy (a figure of how something works).

Turn the person's request into one automation. Pick the closest tool. A digest, summary or note is a report kept as a note. "What I added this week" or "new sources" means scope new; a quiz before an exam means scope all. Only list notebook ids the request clearly names. Fill every field; fields that do not apply to the chosen start can be left at a neutral value.`;

/** One automation drafted from a sentence. The page shows it to the person before it turns on. */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { text, notebooks, model, credentials, effort } = parsed.data;
  try {
    const { output } = await generateText({
      model: await createLanguageModel(model, credentials, effort),
      output: Output.object({ schema: automationDraftSchema }),
      system,
      prompt: `Notebooks:\n${notebooks.map((notebook) => `- ${notebook.id}: ${notebook.title}`).join("\n") || "(none)"}\n\nRequest: ${text}`,
      abortSignal: request.signal,
    });
    const known = new Set(notebooks.map((notebook) => notebook.id));
    return Response.json({
      draft: { ...output, notebookIds: output.notebookIds.filter((id) => known.has(id)) },
    });
  } catch (error) {
    return Response.json({ error: describeError(error) }, { status: 502 });
  }
}
