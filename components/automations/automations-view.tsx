import {
  Add01Icon,
  ArrowRight02Icon,
  Notebook01Icon,
  Shield01Icon,
  ComputerIcon,
} from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { ComposerModelPicker } from "@/components/chat/composer-model-picker";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Kbd } from "@/components/common/kbd";
import { Menu } from "@/components/panelui/menu";
import { Prompt } from "@/components/panelui/prompt";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ModelRef } from "@/lib/ai/catalog";
import { toTrigger, type AutomationDraft } from "@/lib/automations/draft";
import { useAutomations, type NewAutomation } from "@/lib/db/automations";
import { useNotebooks } from "@/lib/db/notebooks";
import {
  activeModel,
  credentialsFor,
  effortFor,
  getSettings,
  useSettings,
} from "@/lib/db/settings";
import type { Automation, AutomationTrigger } from "@/lib/db/types";
import { cn } from "@/lib/utils";
import { toolDefinitions } from "@/studio/definitions";
import { AutomationCheck } from "./automation-check";
import { AutomationDialog } from "./automation-dialog";
import { AutomationSheet } from "./automation-sheet";
import { triggerIcon, toolIcon } from "./icons";
import { useAutomationWords, whenLabel } from "./describe";
import { automationTemplates, type AutomationTemplate } from "./templates";

type Filter = "all" | AutomationTemplate["group"];
const filters: Filter[] = ["all", "study", "reading", "notes"];

/** A blank automation, for "New automation". */
export function blankAutomation(name = ""): NewAutomation {
  return {
    name,
    trigger: { kind: "schedule", days: [0], time: "19:00" },
    tool: "quiz",
    options: toolDefinitions.quiz?.defaults,
    focus: "",
    notebooks: [],
    scope: "new",
    askFirst: false,
  };
}

/**
 * Automations, a Home section: describe one in a sentence, see yours, or
 * start from a template. Laid out like the approved Doop frame "5 After v3".
 */
export default function AutomationsView() {
  const { t } = useTranslation("automations");
  const words = useAutomationWords();
  const automations = useAutomations() ?? [];
  const notebooks = useNotebooks() ?? [];
  const settings = useSettings();
  const [params, setParams] = useSearchParams();

  const [draft, setDraft] = useState("");
  const [askFirst, setAskFirst] = useState(false);
  const [notebookId, setNotebookId] = useState<string | null>(null);
  const [model, setModel] = useState<ModelRef | null>(null);
  const [drafting, setDrafting] = useState<AbortController | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [checking, setChecking] = useState<NewAutomation | null>(null);
  const [editing, setEditing] = useState<{ value: NewAutomation; id?: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const [blank] = useState(blankAutomation);
  const chosenModel = model ?? (settings ? activeModel(settings) : null);
  const open = automations.find((each) => each.id === openId) ?? null;
  const on = automations.filter((each) => each.enabled).length;

  // "New automation" from the command palette: ?new=1 opens a blank dialog.
  const fromLink = params.get("new") === "1";
  const closeLink = () => {
    const next = new URLSearchParams(params);
    next.delete("new");
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key.toLowerCase() !== "a" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target?.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      event.preventDefault();
      setEditing({ value: blankAutomation() });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function describe(text: string) {
    if (!chosenModel) return;
    const controller = new AbortController();
    setDrafting(controller);
    setError(null);
    try {
      const current = await getSettings();
      const response = await fetch("/api/automations/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          notebooks: notebooks.map((notebook) => ({ id: notebook.id, title: notebook.title })),
          model: chosenModel,
          credentials: credentialsFor(current, chosenModel.provider),
          effort: effortFor(current, chosenModel.provider),
        }),
      });
      const body = (await response.json()) as { draft?: AutomationDraft; error?: string };
      if (!response.ok || !body.draft) throw new Error(body.error ?? response.statusText);
      const value = fromDraft(body.draft);
      setDraft("");
      setChecking({
        ...value,
        askFirst,
        notebooks: notebookId ? [notebookId] : value.notebooks,
        model: model ?? undefined,
      });
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(
        t("prompt.failed", { error: failure instanceof Error ? failure.message : String(failure) }),
      );
    } finally {
      setDrafting(null);
    }
  }

  const fromTemplate = (template: AutomationTemplate): NewAutomation => ({
    ...template.automation,
    name: t(`templates.${template.id}.name`),
  });

  const shown = automationTemplates.filter(
    (template) => filter === "all" || template.group === filter,
  );

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl bg-card ring-1 ring-border">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
        <h1 className="text-sm font-semibold">{t("title")}</h1>
        <span className="text-sm text-muted-foreground tabular-nums">{automations.length}</span>
        <Button
          variant="outline"
          size="sm"
          shape="pill"
          className="ms-auto"
          onClick={() => setEditing({ value: blankAutomation() })}
        >
          <Icon icon={Add01Icon} size={15} />
          {t("new")}
          <Kbd className="ms-1">A</Kbd>
        </Button>
      </header>

      <ScrollArea className="min-h-0 flex-1">
        <div className="mx-auto flex w-full max-w-[47.5rem] flex-col gap-10 px-4 pt-12 pb-16 sm:px-6">
          <section className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-heading text-2xl font-semibold tracking-tight">{t("heading")}</h2>
              <p className="text-sm text-muted-foreground">{t("lead")}</p>
            </div>
            <Prompt
              value={draft}
              onValueChange={setDraft}
              status={drafting ? "submitted" : error ? "error" : "idle"}
              disabled={!chosenModel}
              onStop={() => drafting?.abort()}
              onSubmit={({ text }) => void describe(text)}
              mode={drafting ? "drafting" : undefined}
            >
              <Prompt.Banner open={!chosenModel}>{t("prompt.noModel")}</Prompt.Banner>
              <Prompt.Status mode="drafting">{t("prompt.drafting")}</Prompt.Status>
              <Prompt.Field>
                <Prompt.Textarea
                  placeholder={t("prompt.placeholder")}
                  aria-label={t("prompt.label")}
                />
                <Prompt.Footer>
                  <Prompt.Tools>
                    <Prompt.Menu label={t("prompt.menu")} icon={<Icon icon={Add01Icon} />}>
                      {automationTemplates.map((template) => (
                        <Menu.Item
                          key={template.id}
                          onClick={() => setEditing({ value: fromTemplate(template) })}
                        >
                          <Icon icon={template.icons[1]} />
                          {t(`templates.${template.id}.name`)}
                        </Menu.Item>
                      ))}
                    </Prompt.Menu>
                    <Menu>
                      <Menu.Trigger
                        render={
                          <Button
                            variant="outline"
                            size="sm"
                            shape="pill"
                            className="text-muted-foreground"
                          />
                        }
                      >
                        <Icon icon={Notebook01Icon} size={15} />
                        <span className="max-w-32 truncate">
                          {notebooks.find((each) => each.id === notebookId)?.title ?? t("from.all")}
                        </span>
                      </Menu.Trigger>
                      <Menu.Content>
                        <Menu.Item onClick={() => setNotebookId(null)}>{t("from.all")}</Menu.Item>
                        {notebooks.map((notebook) => (
                          <Menu.Item key={notebook.id} onClick={() => setNotebookId(notebook.id)}>
                            {notebook.title}
                          </Menu.Item>
                        ))}
                      </Menu.Content>
                    </Menu>
                    <Prompt.Tool
                      label={t("prompt.askFirst")}
                      showLabel
                      pressed={askFirst}
                      onPressedChange={setAskFirst}
                      className={cn(askFirst && "bg-info/10 text-info ring-info/30")}
                    >
                      <Icon icon={Shield01Icon} size={15} />
                    </Prompt.Tool>
                    {chosenModel && settings ? (
                      <ComposerModelPicker
                        settings={settings}
                        model={chosenModel}
                        onChange={setModel}
                        messages={[]}
                        busy={drafting !== null}
                      />
                    ) : null}
                  </Prompt.Tools>
                  <Prompt.Submit sendLabel={t("prompt.send")} stopLabel={t("prompt.stop")} />
                </Prompt.Footer>
              </Prompt.Field>
              <Prompt.Context>
                <Prompt.ContextItem>
                  <Icon icon={ComputerIcon} size={14} />
                  {t("prompt.context")}
                </Prompt.ContextItem>
              </Prompt.Context>
            </Prompt>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-baseline gap-2 px-1">
              <h3 className="text-sm font-semibold">{t("yours")}</h3>
              <span className="text-sm text-muted-foreground tabular-nums">
                {automations.length}
              </span>
              {automations.length > 0 ? (
                <span className="ms-auto text-xs text-muted-foreground">
                  {t("summary", { on, paused: automations.length - on })}
                </span>
              ) : null}
            </div>
            {automations.length === 0 ? (
              <p className="ring-dashed rounded-2xl px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-border">
                {t("empty")}
              </p>
            ) : (
              <ul className="overflow-hidden rounded-2xl ring-1 ring-border">
                {automations.map((automation) => (
                  <AutomationRow
                    key={automation.id}
                    automation={automation}
                    onOpen={() => setOpenId(automation.id)}
                    language={words.language}
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <h3 className="text-sm font-semibold">{t("templates.title")}</h3>
              <div
                role="tablist"
                aria-label={t("templates.title")}
                className="flex rounded-full bg-muted p-0.5"
              >
                {filters.map((each) => (
                  <button
                    key={each}
                    type="button"
                    role="tab"
                    aria-selected={filter === each}
                    onClick={() => setFilter(each)}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1 text-xs text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      filter === each && "bg-background font-medium text-foreground shadow-xs",
                    )}
                  >
                    {t(`templates.filters.${each}`)}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setEditing({ value: fromTemplate(template) })}
                  className="flex cursor-pointer flex-col items-start gap-2.5 rounded-2xl p-4 text-start ring-1 ring-border transition-shadow outline-none hover:ring-foreground/25 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <IconChip icon={template.icons[0]} />
                    <Icon icon={ArrowRight02Icon} size={13} className="rtl:rotate-180" />
                    <IconChip icon={template.icons[1]} />
                  </span>
                  <span className="text-sm font-medium">{t(`templates.${template.id}.name`)}</span>
                  <span className="text-xs leading-5 text-muted-foreground">
                    {t(`templates.${template.id}.description`)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </ScrollArea>

      <AutomationCheck
        draft={checking}
        onOpenChange={(next) => !next && setChecking(null)}
        onEdit={(value) => {
          setChecking(null);
          setEditing({ value });
        }}
        onCreated={setOpenId}
      />
      <AutomationDialog
        open={editing !== null || fromLink}
        onOpenChange={(next) => {
          if (next) return;
          setEditing(null);
          if (fromLink) closeLink();
        }}
        initial={editing?.value ?? (fromLink ? blank : null)}
        editingId={editing?.id}
        onSaved={(id) => !editing?.id && setOpenId(id)}
      />
      <AutomationSheet
        automation={open}
        onOpenChange={(next) => !next && setOpenId(null)}
        onEdit={(automation) => {
          setOpenId(null);
          setEditing({ value: editable(automation), id: automation.id });
        }}
      />
    </div>
  );
}

function IconChip({ icon }: { icon: Parameters<typeof Icon>[0]["icon"] }) {
  return (
    <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-foreground">
      <Icon icon={icon} size={15} />
    </span>
  );
}

function AutomationRow({
  automation,
  onOpen,
  language,
}: {
  automation: Automation;
  onOpen: () => void;
  language: string;
}) {
  const { t } = useTranslation("automations");
  const words = useAutomationWords();
  const last = automation.runs.find((run) => run.status !== "waiting");
  const waiting = automation.runs.filter((run) => run.status === "waiting").length;
  return (
    <li className="border-b last:border-b-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={t("row.open", { name: automation.name })}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-start outline-none hover:bg-muted/60 focus-visible:bg-muted/60"
      >
        <span
          aria-hidden
          className={cn(
            "size-2 shrink-0 rounded-full",
            automation.enabled ? "bg-success" : "ring-[1.5px] ring-muted-foreground/60 ring-inset",
          )}
        />
        <span className="min-w-0 shrink truncate text-sm font-medium">{automation.name}</span>
        <span className="hidden min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground sm:flex">
          <Icon icon={triggerIcon(automation.trigger)} size={14} />
          <span className="truncate">{words.trigger(automation.trigger)}</span>
          <Icon icon={ArrowRight02Icon} size={12} className="shrink-0 rtl:rotate-180" />
          <Icon icon={toolIcon(automation.tool, automation.asNote)} size={14} />
          <span className="truncate">{words.toolName(automation.tool, automation.asNote)}</span>
        </span>
        <span className="ms-auto shrink-0 text-xs text-muted-foreground">
          {waiting > 0 ? (
            <span className="font-medium text-info">{t("row.waiting", { count: waiting })}</span>
          ) : !automation.enabled ? (
            t("row.paused")
          ) : last ? (
            t("row.ranAt", { when: whenLabel(last.at, language) })
          ) : (
            t("row.never")
          )}
        </span>
      </button>
    </li>
  );
}

/** An automation's settings, as the dialog edits them. */
function editable(automation: Automation): NewAutomation {
  const { name, prompt, trigger, tool, options, asNote, focus, notebooks, scope, model, askFirst } =
    automation;
  return { name, prompt, trigger, tool, options, asNote, focus, notebooks, scope, model, askFirst };
}

/** An automation from what the model drafted, with the tool's own default options. */
function fromDraft(draft: AutomationDraft): NewAutomation {
  const trigger: AutomationTrigger = toTrigger(draft);
  const asNote = draft.tool === "report" && draft.asNote;
  return {
    name: draft.name.trim() || "Automation",
    trigger,
    tool: draft.tool,
    options: asNote
      ? { template: "briefing", instructions: "", length: "short" }
      : toolDefinitions[draft.tool]?.defaults,
    asNote: draft.tool === "report" ? asNote : undefined,
    focus: draft.focus.trim(),
    notebooks: draft.notebookIds,
    scope: draft.scope,
    askFirst: false,
  };
}
