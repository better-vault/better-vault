import { PencilEdit02Icon, PlayIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Icon } from "@/components/icon";
import { Button } from "@/components/panelui/button";
import { Sheet } from "@/components/panelui/sheet";
import { Switch } from "@/components/panelui/switch";
import { fire, manualFires, perform, skip } from "@/lib/automations/engine";
import { deleteAutomation, updateAutomation } from "@/lib/db/automations";
import { useNotebooks } from "@/lib/db/notebooks";
import type { Automation, AutomationRun } from "@/lib/db/types";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { useAutomationWords, whenLabel } from "./describe";

/** One automation: on or off, run now, its settings, runs waiting for an OK and its history. */
export function AutomationSheet({
  automation,
  onOpenChange,
  onEdit,
}: {
  automation: Automation | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (automation: Automation) => void;
}) {
  const { t: tCommon } = useTranslation();
  return (
    <Sheet side="right" open={automation !== null} onOpenChange={onOpenChange}>
      <Sheet.Content closeLabel={tCommon("actions.close")}>
        {automation ? (
          <SheetParts automation={automation} onEdit={onEdit} onClose={() => onOpenChange(false)} />
        ) : null}
      </Sheet.Content>
    </Sheet>
  );
}

function SheetParts({
  automation,
  onEdit,
  onClose,
}: {
  automation: Automation;
  onEdit: (automation: Automation) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation("automations");
  const { t: tStudio } = useTranslation("studio");
  const words = useAutomationWords();
  const notebooks = useNotebooks() ?? [];
  const [deleting, setDeleting] = useState(false);
  const [running, setRunning] = useState(false);
  const notebookTitle = (id: string) => notebooks.find((each) => each.id === id)?.title ?? "";
  const waiting = automation.runs.filter((run) => run.status === "waiting");
  const next = words.next(automation.trigger);

  async function runNow() {
    setRunning(true);
    try {
      const fires = await manualFires(automation, words.reasons);
      if (fires.length === 0) {
        toast(t("sheet.nothingToRun"));
        return;
      }
      for (const each of fires) void fire(automation, each, tStudio);
      toast.success(t("sheet.started", { count: fires.length }));
    } finally {
      setRunning(false);
    }
  }

  const settings: [string, string][] = [
    [t("from.label"), words.from(automation, notebooks)],
    [t("make.label"), words.toolName(automation.tool, automation.asNote)],
    [t("sheet.model"), automation.model?.modelId ?? t("make.promptModel")],
    [t("askFirst.label"), automation.askFirst ? t("sheet.yes") : t("sheet.no")],
  ];

  return (
    <>
      <Sheet.Header
        title={automation.name}
        description={`${words.trigger(automation.trigger)} → ${words.toolName(automation.tool, automation.asNote)}`}
      />
      <Sheet.Body>
        <div className="flex flex-col gap-6">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-muted px-4 py-3">
            <Switch
              checked={automation.enabled}
              color="success"
              onCheckedChange={(enabled) => void updateAutomation(automation.id, { enabled })}
            />
            <span className="text-sm font-medium">
              {automation.enabled ? t("sheet.on") : t("sheet.paused")}
            </span>
            <span className="ms-auto text-xs text-muted-foreground">
              {automation.enabled
                ? next
                  ? t("sheet.next", { when: next })
                  : t("sheet.nextEvent")
                : null}
            </span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" shape="pill" onClick={() => void runNow()} loading={running}>
              <Icon icon={PlayIcon} size={16} />
              {t("sheet.runNow")}
            </Button>
            <Button variant="outline" shape="pill" onClick={() => onEdit(automation)}>
              <Icon icon={PencilEdit02Icon} size={16} />
              {t("sheet.edit")}
            </Button>
          </div>

          <section>
            <h3 className="mb-1 text-xs font-medium text-muted-foreground">
              {t("sheet.settings")}
            </h3>
            <dl className="divide-y">
              {settings.map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4 py-2.5 text-sm"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="truncate text-end">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {waiting.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-xs font-medium text-muted-foreground">{t("sheet.waiting")}</h3>
              {waiting.map((run) => (
                <div
                  key={run.id}
                  className="flex flex-col gap-3 rounded-2xl p-4 ring-1 ring-border"
                >
                  <p className="text-sm font-medium">
                    {words.toolName(automation.tool, automation.asNote)} ·{" "}
                    {notebookTitle(run.notebookId)}
                  </p>
                  <p className="text-[0.8125rem] leading-5 text-muted-foreground">
                    {t("sheet.waitingBody", {
                      reason: run.reason,
                      count: run.sourceIds.length,
                      notebook: notebookTitle(run.notebookId),
                    })}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      shape="pill"
                      size="sm"
                      onClick={() => void perform(automation.id, run.id, tStudio)}
                    >
                      {t("sheet.allow")}
                    </Button>
                    <Button
                      variant="outline"
                      shape="pill"
                      size="sm"
                      onClick={() => void skip(automation.id, run.id)}
                    >
                      {t("sheet.skip")}
                    </Button>
                  </div>
                </div>
              ))}
            </section>
          ) : null}

          <section>
            <h3 className="mb-1 text-xs font-medium text-muted-foreground">{t("sheet.runs")}</h3>
            {automation.runs.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">{t("sheet.noRuns")}</p>
            ) : (
              <ol className="divide-y">
                {automation.runs.map((run) => (
                  <RunRow
                    key={run.id}
                    run={run}
                    notebook={notebookTitle(run.notebookId)}
                    language={words.language}
                    onOpen={onClose}
                  />
                ))}
              </ol>
            )}
          </section>

          <Button
            variant="ghost"
            className="self-center text-muted-foreground"
            onClick={() => setDeleting(true)}
          >
            {t("sheet.delete")}
          </Button>
        </div>
      </Sheet.Body>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("sheet.deleteTitle", { name: automation.name })}
        body={t("sheet.deleteBody")}
        confirmLabel={t("sheet.delete")}
        onConfirm={() => {
          void deleteAutomation(automation.id).then(() => toast(t("sheet.deleted")));
          setDeleting(false);
          onClose();
        }}
      />
    </>
  );
}

const dot: Record<AutomationRun["status"], string> = {
  waiting: "bg-info",
  running: "bg-warning animate-pulse motion-reduce:animate-none",
  done: "bg-success",
  failed: "bg-destructive",
  skipped: "bg-muted-foreground/40",
};

function RunRow({
  run,
  notebook,
  language,
  onOpen,
}: {
  run: AutomationRun;
  notebook: string;
  language: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation("automations");
  const link = run.noteId
    ? {
        to: `${routes.home}?view=notes&note=${encodeURIComponent(run.noteId)}`,
        label: t("sheet.openNote"),
      }
    : run.outputId && run.status === "done"
      ? {
          to: `${routes.notebook(run.notebookId)}?output=${encodeURIComponent(run.outputId)}`,
          label: t("sheet.open"),
        }
      : null;
  return (
    <li className="flex items-start gap-3 py-3">
      <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", dot[run.status])} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{t(`sheet.status.${run.status}`)}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[run.reason, notebook].filter(Boolean).join(" · ")}
        </p>
        {run.error ? <p className="mt-0.5 text-xs text-destructive">{run.error}</p> : null}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="text-xs text-muted-foreground">{whenLabel(run.at, language)}</span>
        {link ? (
          <Link
            to={link.to}
            onClick={onOpen}
            className="text-xs font-medium underline-offset-4 hover:underline"
          >
            {link.label}
          </Link>
        ) : null}
      </div>
    </li>
  );
}
