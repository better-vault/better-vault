import { z } from "zod";
import type { AutomationTrigger } from "@/lib/db/types";
import type { StudioToolId } from "@/studio/tools";

/**
 * Shared by the page and the server: the Studio tools an automation can run,
 * and the draft a model writes from a sentence ("every Sunday, quiz me on
 * what I added this week").
 */

/** The tools an automation can run: every tool a model makes. */
export const automationTools = [
  "quiz",
  "flashcards",
  "report",
  "audio-overview",
  "mind-map",
  "data-table",
  "slide-deck",
  "infographic",
  "anatomy",
] as const satisfies readonly StudioToolId[];

export type AutomationToolId = (typeof automationTools)[number];

export const isAutomationTool = (id: string): id is AutomationToolId =>
  (automationTools as readonly string[]).includes(id);

/** What the model returns. Flat, so every model can fill it; `toTrigger` makes the trigger. */
export const automationDraftSchema = z.object({
  name: z.string().describe("A short name, 2 to 5 words, in the language of the request"),
  when: z
    .enum(["schedule", "source", "calendar"])
    .describe(
      "schedule: at a time on some days; source: when a source is added to a notebook; calendar: some days before a calendar entry",
    ),
  days: z
    .array(z.number().int().min(0).max(6))
    .describe("For schedule: days of the week, 0 is Sunday; empty for every day"),
  time: z.string().describe('For schedule: the time of day, 24-hour "HH:MM"; "09:00" if not said'),
  sources: z
    .enum(["any", "pdf", "link", "video"])
    .describe("For source: which sources count; link covers web pages and videos"),
  daysBefore: z.number().int().min(0).max(30).describe("For calendar: how many days before"),
  match: z
    .string()
    .describe('For calendar: a word the entry\'s title must hold, such as "exam"; empty for any'),
  tool: z.enum(automationTools).describe("What it makes"),
  asNote: z.boolean().describe("For report: also keep it as a note"),
  focus: z.string().describe("What the output should be about, if the request says; else empty"),
  notebookIds: z
    .array(z.string())
    .describe(
      "The ids of the notebooks it is about, if the request names some; else empty for all",
    ),
  scope: z
    .enum(["new", "all"])
    .describe("new: only sources added since it last ran; all: every selected source"),
});

export type AutomationDraft = z.infer<typeof automationDraftSchema>;

/** The trigger a draft describes. */
export function toTrigger(draft: AutomationDraft): AutomationTrigger {
  switch (draft.when) {
    case "schedule":
      return {
        kind: "schedule",
        days: [...new Set(draft.days)].sort(),
        time: /^\d{1,2}:\d{2}$/.test(draft.time) ? draft.time : "09:00",
      };
    case "source":
      return { kind: "source", sources: draft.sources };
    case "calendar":
      return { kind: "calendar", daysBefore: draft.daysBefore, match: draft.match.trim() };
  }
}
