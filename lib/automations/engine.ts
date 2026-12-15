import type { TFunction } from "i18next";
import {
  addRun,
  getAutomation,
  listAutomations,
  markChecked,
  patchRun,
} from "@/lib/db/automations";
import { createNote } from "@/lib/db/notes";
import { getSettings } from "@/lib/db/settings";
import { store } from "@/lib/db/store";
import type { Automation, AutomationRun, Notebook, Source } from "@/lib/db/types";
import { vaultOf } from "@/lib/db/vaults";
import { stripCitations } from "@/lib/grounding/passages";
import { generateOutput, startOutput, studioErrorMessage } from "@/lib/studio/generate";
import type { SavedOptions } from "@/studio/types";
import { calendarFires, latestScheduled, notebooksForEntry, sourceCounts } from "./triggers";

/**
 * Runs automations in the page: what is due since each one last looked, and
 * the runs that follow. Everything stays on this device; outputs are made
 * with the person's own keys, like any Studio output.
 */

/** Runs being performed in this page. A run left "running" by a closed page is not here. */
const activeRuns = new Set<string>();

/** One run an automation should make: a notebook, its sources and why. */
export interface Fire {
  notebookId: string;
  sourceIds: string[];
  reason: string;
}

/** The words a run's reason is written with, in the page's language. */
export interface ReasonWords {
  scheduled: (at: number) => string;
  added: (title: string) => string;
  upcoming: (title: string) => string;
  manual: () => string;
}

/** When the automation last ran in this notebook, or when it was made. */
function lastRunIn(automation: Automation, notebookId: string): number {
  const run = automation.runs.find(
    (each) => each.notebookId === notebookId && each.status !== "skipped",
  );
  return run?.at ?? automation.createdAt;
}

/** The sources a run in this notebook uses: new since its last run, or every selected one. */
function sourcesFor(automation: Automation, notebookId: string, all: readonly Source[]): string[] {
  const inNotebook = all.filter((source) => source.notebookId === notebookId);
  const since = lastRunIn(automation, notebookId);
  const chosen =
    automation.scope === "new"
      ? inNotebook.filter((source) => source.createdAt > since)
      : inNotebook.filter((source) => source.selected);
  return chosen.map((source) => source.id);
}

/** The notebooks an automation works in: its own, or all of them. */
function notebooksOf(automation: Automation, notebooks: readonly Notebook[]): Notebook[] {
  if (automation.notebooks.length === 0) return [...notebooks];
  const wanted = new Set(automation.notebooks);
  return notebooks.filter((notebook) => wanted.has(notebook.id));
}

/** The runs an automation is due for in (checkedAt, now]. */
export async function dueFires(
  automation: Automation,
  now: number,
  words: ReasonWords,
): Promise<Fire[]> {
  const from = automation.checkedAt;
  const { trigger } = automation;
  const [notebooks, sources] = await Promise.all([
    store().listNotebooks(),
    store().listAllSources(),
  ]);
  const mine = notebooksOf(automation, notebooks);

  if (trigger.kind === "source") {
    const ids = new Set(mine.map((notebook) => notebook.id));
    return sources
      .filter(
        (source) =>
          ids.has(source.notebookId) &&
          source.createdAt > from &&
          source.createdAt <= now &&
          sourceCounts(trigger, source),
      )
      .map((source) => ({
        notebookId: source.notebookId,
        sourceIds: [source.id],
        reason: words.added(source.title),
      }));
  }

  if (trigger.kind === "schedule") {
    const due = latestScheduled(trigger, from, now);
    if (due === null) return [];
    return mine.flatMap((notebook) => {
      const ids = sourcesFor(automation, notebook.id, sources);
      return ids.length > 0
        ? [{ notebookId: notebook.id, sourceIds: ids, reason: words.scheduled(due) }]
        : [];
    });
  }

  const entries = await store().listCalendar();
  return calendarFires(trigger, entries, from, now).flatMap((entry) => {
    const about = automation.notebooks.length > 0 ? mine : notebooksForEntry(entry, notebooks);
    return about.flatMap((notebook) => {
      const ids = sourcesFor(automation, notebook.id, sources);
      return ids.length > 0
        ? [{ notebookId: notebook.id, sourceIds: ids, reason: words.upcoming(entry.title) }]
        : [];
    });
  });
}

/** The runs "Run now" makes: every notebook of the automation that has sources to use. */
export async function manualFires(automation: Automation, words: ReasonWords): Promise<Fire[]> {
  const [notebooks, sources] = await Promise.all([
    store().listNotebooks(),
    store().listAllSources(),
  ]);
  return notebooksOf(automation, notebooks).flatMap((notebook) => {
    const inNotebook = sources.filter((source) => source.notebookId === notebook.id);
    // Run now uses what it would use at its next run, or the selected sources when nothing is new.
    const next = sourcesFor(automation, notebook.id, sources);
    const ids =
      next.length > 0
        ? next
        : inNotebook.filter((source) => source.selected).map((source) => source.id);
    return ids.length > 0
      ? [{ notebookId: notebook.id, sourceIds: ids, reason: words.manual() }]
      : [];
  });
}

/** Starts a run, or saves it as waiting for the person's OK. */
export async function fire(
  automation: Automation,
  run: Fire,
  t: TFunction<"studio">,
): Promise<AutomationRun | undefined> {
  const saved = await addRun(automation.id, {
    at: Date.now(),
    status: automation.askFirst ? "waiting" : "running",
    ...run,
  });
  // The run is saved before this returns; making the output goes on after it.
  if (saved && !automation.askFirst) void perform(automation.id, saved.id, t);
  return saved;
}

/** Runs a saved run: allowed by the person, or started at once. */
export async function perform(
  automationId: string,
  runId: string,
  t: TFunction<"studio">,
): Promise<void> {
  if (activeRuns.has(runId)) return;
  activeRuns.add(runId);
  try {
    await performRun(automationId, runId, t);
  } finally {
    activeRuns.delete(runId);
  }
}

async function performRun(automationId: string, runId: string, t: TFunction<"studio">) {
  const automation = await getAutomation(automationId);
  const run = automation?.runs.find((each) => each.id === runId);
  if (!automation || !run) return;
  if (run.status !== "running") await patchRun(automationId, runId, { status: "running" });
  const options: SavedOptions = {
    common: {
      language: (await getSettings()).answerLanguage,
      focus: automation.focus,
      sourceIds: run.sourceIds,
    },
    tool: automation.options,
  };
  let outputId: string;
  try {
    outputId = await startOutput(run.notebookId, automation.tool, options, t, automation.model);
  } catch (error) {
    await patchRun(automationId, runId, {
      status: "failed",
      error: studioErrorMessage(error, t),
    });
    return;
  }
  await patchRun(automationId, runId, { outputId });
  const finished = await generateOutput(outputId, automation.tool, options, t, automation.model);
  const output = await store().getOutput(outputId);
  if (!finished || !output) {
    await patchRun(automationId, runId, { status: "failed", error: output?.error });
    return;
  }
  const done: Partial<AutomationRun> = { status: "done" };
  const markdown = (output.data as { markdown?: unknown } | undefined)?.markdown;
  if (automation.asNote && typeof markdown === "string") {
    const notebook = await store().getNotebook(run.notebookId);
    if (notebook) {
      const note = await createNote({
        vaultId: vaultOf(notebook),
        title: output.title,
        body: `${stripCitations(markdown).trim()}\n\n[[nb:${notebook.title}]]\n`,
        notebookId: notebook.id,
        createdBy: automation.name,
      });
      done.noteId = note.id;
    }
  }
  await patchRun(automationId, runId, done);
}

/** Leaves a waiting run without making anything. */
export function skip(automationId: string, runId: string): Promise<void> {
  return patchRun(automationId, runId, { status: "skipped" });
}

/**
 * Looks at every turned-on automation once: starts what is due since it last
 * looked, then moves its clock to now. Runs left "running" by a page that
 * closed are marked failed.
 */
export async function checkAutomations(
  t: TFunction<"studio">,
  words: ReasonWords,
  interrupted: string,
): Promise<void> {
  const now = Date.now();
  for (const automation of await listAutomations()) {
    for (const run of automation.runs)
      if (run.status === "running" && !activeRuns.has(run.id))
        await patchRun(automation.id, run.id, { status: "failed", error: interrupted });
    if (!automation.enabled) continue;
    const fires = await dueFires(automation, now, words);
    await markChecked(automation.id, now);
    for (const each of fires) await fire({ ...automation, checkedAt: now }, each, t);
  }
}
