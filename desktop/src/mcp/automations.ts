import { randomUUID } from "node:crypto";
import { z } from "zod";
import { automationTools } from "../../../lib/automations/draft";
import { toolDefinitions } from "../../../studio/definitions";
import type { Automation } from "../../../lib/db/types";
import { failure, guarded, text, turnedOff, type ToolContext } from "./context";

/**
 * Automations: what runs on its own while the app is open (a schedule, a new
 * source or a calendar entry starts a Studio tool). Agents can list them,
 * add one (it arrives paused, for the user to check and turn on), pause or
 * resume one, and delete one. Runs happen in the app's window, never here.
 */
export function registerAutomationTools(ctx: ToolContext) {
  const { mcp, store, log, changed, canWrite } = ctx;

  const automationOut = (automation: Automation) => ({
    id: automation.id,
    name: automation.name,
    enabled: automation.enabled,
    trigger: automation.trigger,
    tool: automation.tool,
    asNote: automation.asNote || undefined,
    focus: automation.focus || undefined,
    notebooks: automation.notebooks,
    scope: automation.scope,
    askFirst: automation.askFirst,
    lastRun: automation.runs[0]
      ? { at: new Date(automation.runs[0].at).toISOString(), status: automation.runs[0].status }
      : undefined,
  });

  const trigger = z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("schedule"),
      days: z.array(z.number().int().min(0).max(6)).describe("0 is Sunday; empty for every day"),
      time: z
        .string()
        .regex(/^\d{1,2}:\d{2}$/)
        .describe('Local time, "HH:MM"'),
    }),
    z.object({
      kind: z.literal("source"),
      sources: z.enum(["any", "pdf", "link", "video"]),
    }),
    z.object({
      kind: z.literal("calendar"),
      daysBefore: z.number().int().min(0).max(30),
      match: z.string().max(80).describe("A word the entry's title must hold; empty for any"),
    }),
  ]);

  mcp.registerTool(
    "list_automations",
    {
      description:
        "List the user's automations: what starts each, what it makes, and its last run.",
      annotations: { readOnlyHint: true },
    },
    async () =>
      guarded(() => {
        log("list_automations");
        return text(
          store
            .listAutomations()
            .sort((a, b) => b.createdAt - a.createdAt)
            .map(automationOut),
        );
      }),
  );

  mcp.registerTool(
    "create_automation",
    {
      description:
        "Add an automation. It arrives paused: the user checks it in Automations and turns it on. The tool's options are its defaults; the user can change them there.",
      inputSchema: {
        name: z.string().min(1).max(80),
        trigger,
        tool: z.enum(automationTools),
        asNote: z.boolean().optional().describe("For report: also keep it as a note"),
        focus: z.string().max(500).optional().describe("What the output should be about"),
        notebooks: z
          .array(z.string())
          .max(50)
          .optional()
          .describe("Notebook ids it works in; empty or left out for all"),
        scope: z
          .enum(["new", "all"])
          .optional()
          .describe("new: sources added since it last ran (default); all: every selected source"),
        askFirst: z.boolean().optional().describe("Each run waits for the user's OK"),
      },
    },
    async (input) =>
      guarded(() => {
        if (!canWrite("automations")) return turnedOff("automations");
        log("create_automation");
        const known = new Set(store.listNotebooks().map((notebook) => notebook.id));
        const unknown = (input.notebooks ?? []).filter((id) => !known.has(id));
        if (unknown.length > 0)
          return failure(
            `No notebook with id ${unknown.join(", ")}. list_notebooks gives the ids.`,
          );
        const now = Date.now();
        const asNote = input.tool === "report" && input.asNote === true;
        const automation: Automation = {
          id: randomUUID(),
          name: input.name.trim(),
          trigger: input.trigger,
          tool: input.tool,
          options: asNote
            ? { template: "briefing", instructions: "", length: "short" }
            : toolDefinitions[input.tool]?.defaults,
          asNote: input.tool === "report" ? asNote : undefined,
          focus: input.focus?.trim() ?? "",
          notebooks: input.notebooks ?? [],
          scope: input.scope ?? "new",
          askFirst: input.askFirst ?? false,
          enabled: false,
          checkedAt: now,
          runs: [],
          createdAt: now,
          updatedAt: now,
        };
        store.putAutomation(automation);
        changed(["automations"]);
        return text({
          created: automationOut(automation),
          note: "Paused until the user turns it on.",
        });
      }),
  );

  mcp.registerTool(
    "set_automation_enabled",
    {
      description:
        "Pause or resume an automation. Resuming starts from now: it does not catch up on what it missed while paused.",
      inputSchema: { id: z.string(), enabled: z.boolean() },
    },
    async ({ id, enabled }) =>
      guarded(() => {
        if (!canWrite("automations")) return turnedOff("automations");
        log("set_automation_enabled");
        const existing = store.getAutomation(id);
        if (!existing)
          return failure("No automation with that id. list_automations gives the ids.");
        const now = Date.now();
        const updated: Automation = {
          ...existing,
          enabled,
          checkedAt: enabled && !existing.enabled ? now : existing.checkedAt,
          updatedAt: now,
        };
        store.putAutomation(updated);
        changed(["automations"]);
        return text({ updated: automationOut(updated) });
      }),
  );

  mcp.registerTool(
    "delete_automation",
    {
      description: "Delete an automation. What it already made stays in the notebooks.",
      inputSchema: { id: z.string() },
      annotations: { destructiveHint: true },
    },
    async ({ id }) =>
      guarded(() => {
        if (!canWrite("automations")) return turnedOff("automations");
        log("delete_automation");
        const existing = store.getAutomation(id);
        if (!existing) return failure("No automation with that id.");
        store.deleteAutomation(id);
        changed(["automations"]);
        return text({ deleted: existing.name });
      }),
  );
}
