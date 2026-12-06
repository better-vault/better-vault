import { useTranslation } from "react-i18next";
import type { ReasonWords } from "@/lib/automations/engine";
import { nextScheduled, parseTime } from "@/lib/automations/triggers";
import type { Automation, AutomationTrigger, Notebook } from "@/lib/db/types";
import type { StudioToolId } from "@/studio/tools";

/** A Sunday, to name the days of the week in the page's language. */
const SUNDAY = new Date(2026, 0, 4);

export function dayName(day: number, language: string, width: "long" | "short" = "long") {
  const date = new Date(SUNDAY);
  date.setDate(SUNDAY.getDate() + day);
  return new Intl.DateTimeFormat(language, { weekday: width }).format(date);
}

export function timeLabel(time: string, language: string) {
  const [hours, minutes] = parseTime(time);
  return new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(
    new Date(2026, 0, 4, hours, minutes),
  );
}

/** A moment as people say it: "Monday, 8:00", "Dec 6, 19:00". */
export function whenLabel(at: number, language: string, now = Date.now()) {
  const soon = Math.abs(at - now) < 6 * 24 * 60 * 60 * 1000;
  return new Intl.DateTimeFormat(language, {
    ...(soon ? { weekday: "long" } : { month: "short", day: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
  }).format(at);
}

const sameDays = (days: readonly number[], wanted: number[]) =>
  days.length === wanted.length && wanted.every((day) => days.includes(day));

/** Words for automations: their trigger, what they make and where from. */
export function useAutomationWords() {
  const { t, i18n } = useTranslation("automations");
  const { t: tStudio } = useTranslation("studio");
  const language = i18n.language;

  const toolName = (tool: StudioToolId, asNote?: boolean) =>
    asNote ? t("make.digest") : tStudio(`tools.${tool}.name`);

  const trigger = (value: AutomationTrigger): string => {
    switch (value.kind) {
      case "schedule": {
        const time = timeLabel(value.time, language);
        if (value.days.length === 0 || value.days.length === 7)
          return t("describe.everyDay", { time });
        if (sameDays(value.days, [1, 2, 3, 4, 5])) return t("describe.weekdays", { time });
        if (sameDays(value.days, [0, 6])) return t("describe.weekends", { time });
        if (value.days.length === 1)
          return t("describe.everyOne", { day: dayName(value.days[0], language), time });
        const days = new Intl.ListFormat(language, { type: "conjunction" }).format(
          value.days.map((day) => dayName(day, language, "short")),
        );
        return t("describe.days", { days, time });
      }
      case "source":
        return value.sources === "pdf"
          ? t("describe.sourcePdf")
          : value.sources === "link"
            ? t("describe.sourceLink")
            : value.sources === "video"
              ? t("describe.sourceVideo")
              : t("describe.sourceAny");
      case "calendar":
        return value.match.trim()
          ? t("describe.calendar", { count: value.daysBefore, match: value.match.trim() })
          : t("describe.calendarAny", { count: value.daysBefore });
    }
  };

  const notebooksLabel = (
    automation: Pick<Automation, "notebooks" | "trigger">,
    all: Notebook[],
  ) => {
    if (automation.notebooks.length === 0)
      return automation.trigger.kind === "calendar" ? t("from.calendarNotebooks") : t("from.all");
    const titles = all
      .filter((notebook) => automation.notebooks.includes(notebook.id))
      .map((notebook) => notebook.title);
    return titles.length === 1
      ? titles[0]
      : t("from.count", { count: automation.notebooks.length });
  };

  const from = (
    automation: Pick<Automation, "notebooks" | "trigger" | "scope">,
    all: Notebook[],
  ) => {
    // Inside a sentence the "all" labels are lowercase.
    const notebooks =
      automation.notebooks.length > 0
        ? notebooksLabel(automation, all)
        : automation.trigger.kind === "calendar"
          ? t("from.calendarIn")
          : t("from.allIn");
    return automation.scope === "new"
      ? t("from.summaryNew", { notebooks })
      : t("from.summaryAll", { notebooks });
  };

  /** When it runs next, for a schedule; null for one that waits for something to happen. */
  const next = (value: AutomationTrigger, now = Date.now()) =>
    value.kind === "schedule" ? whenLabel(nextScheduled(value, now), language, now) : null;

  const reasons: ReasonWords = {
    scheduled: (at) => t("reason.scheduled", { when: whenLabel(at, language) }),
    added: (title) => t("reason.added", { title }),
    upcoming: (title) => t("reason.upcoming", { title }),
    manual: () => t("reason.manual"),
  };

  return { toolName, trigger, from, notebooksLabel, next, reasons, language };
}
