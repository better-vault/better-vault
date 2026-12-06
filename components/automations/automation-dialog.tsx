import {
  Calendar03Icon,
  Clock01Icon,
  FileAddIcon,
  Link01Icon,
  Note01Icon,
  Notebook01Icon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Field } from "@/components/common/field";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Dialog } from "@/components/panelui/dialog";
import { Input } from "@/components/panelui/input";
import { Select } from "@/components/panelui/select";
import { Switch } from "@/components/panelui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { modelKey, parseModelKey } from "@/lib/ai/catalog";
import { automationTools, type AutomationToolId } from "@/lib/automations/draft";
import { createAutomation, updateAutomation, type NewAutomation } from "@/lib/db/automations";
import { useNotebooks } from "@/lib/db/notebooks";
import { availableModels, useSettings } from "@/lib/db/settings";
import type { AutomationTrigger } from "@/lib/db/types";
import { cn } from "@/lib/utils";
import { toolClients } from "@/studio/client";
import { toolDefinitions } from "@/studio/definitions";
import { studioTools } from "@/studio/tools";
import { dayName, timeLabel, useAutomationWords } from "./describe";

type When = "schedule" | "source" | "link" | "calendar";

const whenOf = (trigger: AutomationTrigger): When =>
  trigger.kind === "source" && trigger.sources === "link" ? "link" : trigger.kind;

const triggerFor = (when: When, current: AutomationTrigger): AutomationTrigger => {
  if (whenOf(current) === when) return current;
  switch (when) {
    case "schedule":
      return { kind: "schedule", days: [0], time: "19:00" };
    case "source":
      return { kind: "source", sources: "any" };
    case "link":
      return { kind: "source", sources: "link" };
    case "calendar":
      return { kind: "calendar", daysBefore: 2, match: "exam" };
  }
};

/** The days choices: every day, weekdays, weekends, or one day. */
const dayChoices = ["every", "weekdays", "weekends", "0", "1", "2", "3", "4", "5", "6"] as const;
const daysOf = (choice: string): number[] =>
  choice === "every"
    ? []
    : choice === "weekdays"
      ? [1, 2, 3, 4, 5]
      : choice === "weekends"
        ? [0, 6]
        : [Number(choice)];
const choiceOf = (days: readonly number[]): string => {
  const key = [...days].sort().join(",");
  if (key === "" || key === "0,1,2,3,4,5,6") return "every";
  if (key === "1,2,3,4,5") return "weekdays";
  if (key === "0,6") return "weekends";
  return String(days[0]);
};

const times = Array.from({ length: 48 }, (_, at) => {
  const hours = String(Math.floor(at / 2)).padStart(2, "0");
  return `${hours}:${at % 2 ? "30" : "00"}`;
});

/** The tools shown as buttons; the others are under More. */
const mainTools: AutomationToolId[] = ["quiz", "flashcards", "audio-overview"];
const moreTools = automationTools.filter((tool) => !mainTools.includes(tool));

/** An automation as the dialog edits it. */
export type AutomationFormValue = NewAutomation;

export function AutomationDialog({
  open,
  onOpenChange,
  initial,
  editingId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What it starts with: a template, a drafted sentence or the automation being edited. */
  initial: AutomationFormValue | null;
  /** The automation being edited; a new one is made without it. */
  editingId?: string;
  onSaved?: (id: string) => void;
}) {
  const { t: tCommon } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content size="lg" closeLabel={tCommon("actions.close")}>
        {initial ? (
          <AutomationForm
            key={editingId ?? JSON.stringify(initial)}
            initial={initial}
            editingId={editingId}
            onDone={(id) => {
              onOpenChange(false);
              if (id) onSaved?.(id);
            }}
          />
        ) : null}
      </Dialog.Content>
    </Dialog>
  );
}

function AutomationForm({
  initial,
  editingId,
  onDone,
}: {
  initial: AutomationFormValue;
  editingId?: string;
  onDone: (id?: string) => void;
}) {
  const { t } = useTranslation("automations");
  const { t: tCommon } = useTranslation();
  const words = useAutomationWords();
  const notebooks = useNotebooks();
  const settings = useSettings();
  const [value, setValue] = useState<AutomationFormValue>(initial);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<AutomationFormValue>) =>
    setValue((current) => ({ ...current, ...patch }));

  const when = whenOf(value.trigger);
  const client = toolClients[value.tool];
  const definition = toolDefinitions[value.tool];
  const Form = client?.Form;
  const incomplete = client?.canCreate?.(value.options) === false;
  const customReport =
    value.tool === "report" && (value.options as { template?: string }).template === "custom";
  const models = settings ? availableModels(settings) : [];

  const chooseTool = (tool: AutomationToolId, asNote = false) =>
    set({
      tool,
      asNote: tool === "report" ? asNote : undefined,
      options:
        tool === value.tool
          ? value.options
          : tool === "report" && asNote
            ? { template: "briefing", instructions: "", length: "short" }
            : toolDefinitions[tool]?.defaults,
    });

  async function save() {
    setBusy(true);
    try {
      const automation: AutomationFormValue = { ...value, name: value.name.trim() };
      if (editingId) {
        await updateAutomation(editingId, automation);
        onDone(editingId);
      } else {
        const created = await createAutomation(automation);
        toast.success(t("toast.created", { name: created.name }));
        onDone(created.id);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  const whenChoices: { id: When; icon: typeof Clock01Icon }[] = [
    { id: "schedule", icon: Clock01Icon },
    { id: "source", icon: FileAddIcon },
    { id: "link", icon: Link01Icon },
    { id: "calendar", icon: Calendar03Icon },
  ];

  return (
    <>
      <Dialog.Header
        title={editingId ? t("dialog.editTitle") : t("dialog.newTitle")}
        description={t("dialog.description")}
      />
      <Dialog.Body>
        <Field label={t("dialog.name")} htmlFor="automation-name">
          <Input
            id="automation-name"
            value={value.name}
            placeholder={t("dialog.namePlaceholder")}
            onChange={(event) => set({ name: event.target.value })}
          />
        </Field>

        <Field label={t("when.label")}>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("when.label")}>
            {whenChoices.map((choice) => (
              <Chip
                key={choice.id}
                pressed={when === choice.id}
                onClick={() => set({ trigger: triggerFor(choice.id, value.trigger) })}
              >
                <Icon icon={choice.icon} size={15} />
                {t(`when.${choice.id}`)}
              </Chip>
            ))}
          </div>
          <TriggerFields
            trigger={value.trigger}
            onChange={(trigger) => set({ trigger })}
            language={words.language}
          />
        </Field>

        <Field label={t("from.label")}>
          <Select
            items={[
              { value: "all", label: t("from.all") },
              ...(notebooks ?? []).map((notebook) => ({
                value: notebook.id,
                label: notebook.title,
              })),
            ]}
            value={value.notebooks.length === 1 ? value.notebooks[0] : "all"}
            onValueChange={(next) =>
              typeof next === "string" && set({ notebooks: next === "all" ? [] : [next] })
            }
          >
            <Select.Trigger aria-label={t("from.label")} className="w-full">
              <Icon icon={Notebook01Icon} size={16} className="text-muted-foreground" />
              <Select.Value />
            </Select.Trigger>
            <Select.Content>
              <Select.Item value="all">{t("from.all")}</Select.Item>
              {(notebooks ?? []).map((notebook) => (
                <Select.Item key={notebook.id} value={notebook.id}>
                  {notebook.title}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <Checkbox
              checked={value.scope === "new"}
              onCheckedChange={(checked) => set({ scope: checked === true ? "new" : "all" })}
            />
            {t("from.newOnly")}
          </label>
        </Field>

        <Field label={t("make.label")}>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {mainTools.map((tool) => (
              <ToolTile
                key={tool}
                pressed={value.tool === tool}
                icon={studioTools[tool].icon}
                label={words.toolName(tool)}
                onClick={() => chooseTool(tool)}
              />
            ))}
            <ToolTile
              pressed={value.tool === "report" && value.asNote === true}
              icon={Note01Icon}
              label={t("make.digest")}
              onClick={() => chooseTool("report", true)}
            />
          </div>
          <Select
            items={moreTools.map((tool) => ({ value: tool, label: words.toolName(tool) }))}
            value={
              moreTools.includes(value.tool as AutomationToolId) && !value.asNote
                ? value.tool
                : null
            }
            onValueChange={(next) =>
              typeof next === "string" && chooseTool(next as AutomationToolId)
            }
          >
            <Select.Trigger aria-label={t("make.more")} className="w-full">
              <Select.Value placeholder={t("make.more")} />
            </Select.Trigger>
            <Select.Content>
              {moreTools.map((tool) => (
                <Select.Item key={tool} value={tool}>
                  {words.toolName(tool)}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </Field>

        {Form && definition ? (
          <div className="flex flex-col gap-4 rounded-2xl bg-muted/50 p-4">
            <Form
              value={value.options}
              onChange={(options: unknown) => set({ options })}
              focus={value.focus}
              onFocusChange={(focus: string) => set({ focus })}
              sourceIds={[]}
            />
            {customReport ? null : (
              <Field label={t("make.focus")} htmlFor="automation-focus">
                <Input
                  id="automation-focus"
                  value={value.focus}
                  placeholder={t("make.focusPlaceholder")}
                  onChange={(event) => set({ focus: event.target.value })}
                />
              </Field>
            )}
          </div>
        ) : null}

        {models.length > 0 ? (
          <Field label={t("make.model")}>
            <Select
              items={[
                { value: "", label: t("make.promptModel") },
                ...models.map((ref) => ({ value: modelKey(ref), label: ref.modelId })),
              ]}
              value={value.model ? modelKey(value.model) : ""}
              onValueChange={(next) =>
                typeof next === "string" &&
                set({ model: next ? (parseModelKey(next) ?? undefined) : undefined })
              }
            >
              <Select.Trigger aria-label={t("make.model")} className="w-full">
                <Select.Value />
              </Select.Trigger>
              <Select.Content>
                <Select.Item value="">{t("make.promptModel")}</Select.Item>
                {models.map((ref) => (
                  <Select.Item key={modelKey(ref)} value={modelKey(ref)}>
                    {ref.modelId}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          </Field>
        ) : null}

        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span className="flex flex-col">
            <span className="text-sm font-medium">{t("askFirst.label")}</span>
            <span className="text-xs leading-5 text-muted-foreground">{t("askFirst.hint")}</span>
          </span>
          <Switch checked={value.askFirst} onCheckedChange={(askFirst) => set({ askFirst })} />
        </label>

        <p className="rounded-2xl bg-muted px-4 py-3 text-[0.8125rem] leading-5 text-muted-foreground">
          {t("dialog.info")}
        </p>
        {incomplete ? (
          <p className="text-sm text-destructive">
            {t("dialog.incomplete", { tool: words.toolName(value.tool) })}
          </p>
        ) : null}
      </Dialog.Body>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="secondary" />}>
          {tCommon("actions.cancel")}
        </Dialog.Close>
        <Button
          onClick={() => void save()}
          loading={busy}
          disabled={value.name.trim() === "" || incomplete}
        >
          {editingId ? t("dialog.save") : t("dialog.create")}
        </Button>
      </Dialog.Footer>
    </>
  );
}

/** What starts it, in detail: days and time, which sources, or how early before which entries. */
function TriggerFields({
  trigger,
  onChange,
  language,
}: {
  trigger: AutomationTrigger;
  onChange: (trigger: AutomationTrigger) => void;
  language: string;
}) {
  const { t } = useTranslation("automations");
  if (trigger.kind === "schedule") {
    const dayLabel = (choice: string) =>
      choice === "every" || choice === "weekdays" || choice === "weekends"
        ? t(`days.${choice}`)
        : t("days.one", { day: dayName(Number(choice), language) });
    return (
      <div className="grid grid-cols-2 gap-2">
        <Select
          items={dayChoices.map((choice) => ({ value: choice, label: dayLabel(choice) }))}
          value={choiceOf(trigger.days)}
          onValueChange={(next) =>
            typeof next === "string" && onChange({ ...trigger, days: daysOf(next) })
          }
        >
          <Select.Trigger aria-label={t("days.label")} className="w-full">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            {dayChoices.map((choice) => (
              <Select.Item key={choice} value={choice}>
                {dayLabel(choice)}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
        <Select
          items={times.map((time) => ({ value: time, label: timeLabel(time, language) }))}
          value={times.includes(trigger.time) ? trigger.time : null}
          onValueChange={(next) => typeof next === "string" && onChange({ ...trigger, time: next })}
        >
          <Select.Trigger aria-label={t("time")} className="w-full">
            <Select.Value placeholder={timeLabel(trigger.time, language)} />
          </Select.Trigger>
          <Select.Content>
            {times.map((time) => (
              <Select.Item key={time} value={time}>
                {timeLabel(time, language)}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      </div>
    );
  }
  if (trigger.kind === "source") {
    if (trigger.sources === "link") return null;
    const choices = ["any", "pdf", "video"] as const;
    return (
      <Select
        items={choices.map((choice) => ({ value: choice, label: t(`sources.${choice}`) }))}
        value={trigger.sources}
        onValueChange={(next) =>
          typeof next === "string" &&
          onChange({ ...trigger, sources: next as (typeof choices)[number] })
        }
      >
        <Select.Trigger aria-label={t("sources.label")} className="w-full">
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          {choices.map((choice) => (
            <Select.Item key={choice} value={choice}>
              {t(`sources.${choice}`)}
            </Select.Item>
          ))}
        </Select.Content>
      </Select>
    );
  }
  const early = [1, 2, 3, 4, 5, 7, 14];
  return (
    <div className="grid grid-cols-2 gap-2">
      <Select
        items={early.map((count) => ({
          value: count,
          label: t("calendar.daysBeforeValue", { count }),
        }))}
        value={trigger.daysBefore}
        onValueChange={(next) =>
          typeof next === "number" && onChange({ ...trigger, daysBefore: next })
        }
      >
        <Select.Trigger aria-label={t("calendar.daysBefore")} className="w-full">
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          {early.map((count) => (
            <Select.Item key={count} value={count}>
              {t("calendar.daysBeforeValue", { count })}
            </Select.Item>
          ))}
        </Select.Content>
      </Select>
      <Input
        aria-label={t("calendar.match")}
        value={trigger.match}
        placeholder={t("calendar.matchPlaceholder")}
        onChange={(event) => onChange({ ...trigger, match: event.target.value })}
      />
    </div>
  );
}

function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      role="radio"
      aria-checked={pressed}
      variant="outline"
      size="sm"
      shape="pill"
      onClick={onClick}
      className={cn(
        "text-muted-foreground",
        pressed && "border-foreground font-medium text-foreground ring-1 ring-foreground",
      )}
    >
      {children}
    </Button>
  );
}

function ToolTile({
  pressed,
  icon,
  label,
  onClick,
}: {
  pressed: boolean;
  icon: typeof Note01Icon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex h-16 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-card px-2 text-[0.8125rem] ring-1 ring-border transition-shadow outline-none hover:ring-foreground/25 focus-visible:ring-2 focus-visible:ring-ring",
        pressed && "font-medium ring-2 ring-foreground hover:ring-foreground",
      )}
    >
      <Icon icon={icon} size={18} />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
