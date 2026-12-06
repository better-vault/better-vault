import { generateId } from "ai";
import { useStoreQuery } from "./live";
import { store } from "./store";
import type { Automation, AutomationRun } from "./types";

/** How many runs an automation remembers. */
export const KEPT_RUNS = 20;

/** What a new automation is made of; the rest is filled in. */
export type NewAutomation = Omit<
  Automation,
  "id" | "checkedAt" | "runs" | "createdAt" | "updatedAt" | "enabled"
> &
  Partial<Pick<Automation, "enabled">>;

/** Every automation, newest first. */
export async function listAutomations(): Promise<Automation[]> {
  return (await store().listAutomations()).sort((a, b) => b.createdAt - a.createdAt);
}

export function useAutomations(): Automation[] | undefined {
  return useStoreQuery(listAutomations, [], ["automations"]);
}

export function getAutomation(id: string): Promise<Automation | undefined> {
  return store().getAutomation(id);
}

/** Saves a new automation. It looks only at what happens from now on. */
export async function createAutomation(input: NewAutomation): Promise<Automation> {
  const now = Date.now();
  const automation: Automation = {
    enabled: true,
    ...input,
    name: input.name.trim(),
    id: generateId(),
    checkedAt: now,
    runs: [],
    createdAt: now,
    updatedAt: now,
  };
  await store().putAutomation(automation);
  return automation;
}

/** Changes an automation's settings. Turning it on starts it from now, so it never catches up. */
export async function updateAutomation(
  id: string,
  patch: Partial<Omit<Automation, "id" | "createdAt" | "runs">>,
): Promise<void> {
  const automation = await store().getAutomation(id);
  if (!automation) return;
  const now = Date.now();
  const next: Automation = { ...automation, ...patch, updatedAt: now };
  if (patch.enabled && !automation.enabled) next.checkedAt = now;
  if ("model" in patch && patch.model === undefined) delete next.model;
  await store().putAutomation(next);
}

export function deleteAutomation(id: string): Promise<void> {
  return store().deleteAutomation(id);
}

/** Records a run at the top of its list, forgetting the oldest past `KEPT_RUNS`. */
export async function addRun(
  automationId: string,
  run: Omit<AutomationRun, "id">,
): Promise<AutomationRun | undefined> {
  const automation = await store().getAutomation(automationId);
  if (!automation) return undefined;
  const saved: AutomationRun = { id: generateId(), ...run };
  await store().putAutomation({
    ...automation,
    runs: [saved, ...automation.runs].slice(0, KEPT_RUNS),
  });
  return saved;
}

/** Changes one run, such as when it finishes or the person allows it. */
export async function patchRun(
  automationId: string,
  runId: string,
  patch: Partial<Omit<AutomationRun, "id">>,
): Promise<void> {
  const automation = await store().getAutomation(automationId);
  if (!automation) return;
  await store().putAutomation({
    ...automation,
    runs: automation.runs.map((run) => (run.id === runId ? { ...run, ...patch } : run)),
  });
}

/** Moves an automation's clock on: what happened before `at` has been looked at. */
export async function markChecked(automationId: string, at: number): Promise<void> {
  const automation = await store().getAutomation(automationId);
  if (!automation || automation.checkedAt >= at) return;
  await store().putAutomation({ ...automation, checkedAt: at });
}
