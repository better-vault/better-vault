import { CheckmarkCircle02Icon, Clock01Icon, Notebook01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Dialog } from "@/components/panelui/dialog";
import { createAutomation, type NewAutomation } from "@/lib/db/automations";
import { useNotebooks } from "@/lib/db/notebooks";
import { toolClients } from "@/studio/client";
import { useAutomationWords } from "./describe";

/**
 * What an automation drafted from a sentence will do, before it turns on:
 * when, from where and what it makes. "Edit details" opens the full dialog.
 */
export function AutomationCheck({
  draft,
  onOpenChange,
  onEdit,
  onCreated,
}: {
  draft: NewAutomation | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (draft: NewAutomation) => void;
  onCreated: (id: string) => void;
}) {
  const { t } = useTranslation("automations");
  const { t: tCommon } = useTranslation();
  const words = useAutomationWords();
  const notebooks = useNotebooks() ?? [];
  const [busy, setBusy] = useState(false);
  const incomplete = draft ? toolClients[draft.tool]?.canCreate?.(draft.options) === false : false;
  const next = draft ? words.next(draft.trigger) : null;

  async function turnOn() {
    if (!draft) return;
    setBusy(true);
    try {
      const created = await createAutomation(draft);
      toast.success(t("toast.created", { name: created.name }));
      onOpenChange(false);
      onCreated(created.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={draft !== null} onOpenChange={onOpenChange}>
      <Dialog.Content closeLabel={tCommon("actions.close")}>
        {draft ? (
          <>
            <Dialog.Header title={draft.name} description={t("check.description")} />
            <Dialog.Body>
              <dl className="divide-y rounded-2xl px-4 ring-1 ring-border">
                <Line
                  icon={Clock01Icon}
                  label={t("check.when")}
                  value={words.trigger(draft.trigger)}
                />
                <Line
                  icon={Notebook01Icon}
                  label={t("check.from")}
                  value={words.from(draft, notebooks)}
                />
                <Line
                  icon={CheckmarkCircle02Icon}
                  label={t("check.makes")}
                  value={words.toolName(draft.tool, draft.asNote)}
                  hint={draft.asNote ? t("make.asNote") : t("make.inStudio")}
                />
              </dl>
              <p className="text-[0.8125rem] text-muted-foreground">
                {next ? t("check.firstRun", { when: next }) : t("check.firstEvent")}
              </p>
              {incomplete ? (
                <p className="text-sm text-destructive">
                  {t("check.incomplete", { tool: words.toolName(draft.tool) })}
                </p>
              ) : null}
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="secondary" onClick={() => onEdit(draft)}>
                {t("check.edit")}
              </Button>
              <Button onClick={() => void turnOn()} loading={busy} disabled={incomplete}>
                {t("check.turnOn")}
              </Button>
            </Dialog.Footer>
          </>
        ) : null}
      </Dialog.Content>
    </Dialog>
  );
}

function Line({
  icon,
  label,
  value,
  hint,
}: {
  icon: IconSvgElement;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start gap-3.5 py-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon icon={icon} size={17} />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-[0.9375rem] font-medium">{value}</dd>
        {hint ? <dd className="text-xs text-muted-foreground">{hint}</dd> : null}
      </div>
    </div>
  );
}
