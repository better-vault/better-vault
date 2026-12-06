import type { AutomationTrigger, CalendarEntry, Source } from "@/lib/db/types";

/**
 * When automations fire, worked out from times alone so it can be tested:
 * no store, no clock. Times are milliseconds; days and hours are local.
 */

const DAY = 24 * 60 * 60 * 1000;
/** Calendar automations run at this hour, on the day they are due. */
export const CALENDAR_HOUR = 8;

/** "HH:MM" as hours and minutes; 9:00 when it can't be read. */
export function parseTime(time: string): [number, number] {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return [9, 0];
  return [Math.min(23, Number(match[1])), Math.min(59, Number(match[2]))];
}

function atTime(day: Date, hours: number, minutes: number): Date {
  const at = new Date(day);
  at.setHours(hours, minutes, 0, 0);
  return at;
}

/** Whether a schedule runs on this day of the week. */
const runsOn = (days: readonly number[], day: number) => days.length === 0 || days.includes(day);

/**
 * The latest time a schedule was due in (from, to], or null. Only the
 * latest counts: an automation that missed several runs while the app was
 * closed runs once, not once for each.
 */
export function latestScheduled(
  trigger: Extract<AutomationTrigger, { kind: "schedule" }>,
  from: number,
  to: number,
): number | null {
  const [hours, minutes] = parseTime(trigger.time);
  // Seven days back is enough to find the latest of any weekly schedule.
  for (let back = 0; back <= 7; back += 1) {
    const day = new Date(to);
    day.setDate(day.getDate() - back);
    const at = atTime(day, hours, minutes).getTime();
    if (at > to || !runsOn(trigger.days, day.getDay())) continue;
    return at > from ? at : null;
  }
  return null;
}

/** The next time a schedule is due after `now`. */
export function nextScheduled(
  trigger: Extract<AutomationTrigger, { kind: "schedule" }>,
  now: number,
): number {
  const [hours, minutes] = parseTime(trigger.time);
  for (let ahead = 0; ahead <= 7; ahead += 1) {
    const day = new Date(now);
    day.setDate(day.getDate() + ahead);
    const at = atTime(day, hours, minutes).getTime();
    if (at > now && runsOn(trigger.days, day.getDay())) return at;
  }
  return now + DAY;
}

/** Whether a source added to a notebook is one the trigger waits for. */
export function sourceCounts(
  trigger: Extract<AutomationTrigger, { kind: "source" }>,
  source: Pick<Source, "kind" | "format">,
): boolean {
  switch (trigger.sources) {
    case "any":
      return true;
    case "pdf":
      return source.kind === "pdf" || source.format === "pdf";
    case "link":
      return source.kind === "url" || source.kind === "youtube";
    case "video":
      return source.kind === "youtube";
  }
}

/** The local day an entry starts on, at midnight. All-day entries are dates without a time. */
function startDay(entry: Pick<CalendarEntry, "start">): Date | null {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(entry.start);
  const day = date
    ? new Date(Number(date[1]), Number(date[2]) - 1, Number(date[3]))
    : new Date(entry.start);
  if (Number.isNaN(day.getTime())) return null;
  day.setHours(0, 0, 0, 0);
  return day;
}

/** When a calendar automation is due for an entry: `daysBefore` days ahead of it, in the morning. */
export function calendarDue(
  trigger: Extract<AutomationTrigger, { kind: "calendar" }>,
  entry: Pick<CalendarEntry, "start">,
): number | null {
  const day = startDay(entry);
  if (!day) return null;
  day.setDate(day.getDate() - Math.max(0, trigger.daysBefore));
  return atTime(day, CALENDAR_HOUR, 0).getTime();
}

/** Whether an entry's title holds the trigger's word; every entry counts when there is none. */
export function entryMatches(
  trigger: Extract<AutomationTrigger, { kind: "calendar" }>,
  entry: Pick<CalendarEntry, "title">,
): boolean {
  const word = trigger.match.trim().toLocaleLowerCase();
  return word === "" || entry.title.toLocaleLowerCase().includes(word);
}

/** The entries a calendar automation is due for in (from, to]. */
export function calendarFires<Entry extends Pick<CalendarEntry, "start" | "title">>(
  trigger: Extract<AutomationTrigger, { kind: "calendar" }>,
  entries: readonly Entry[],
  from: number,
  to: number,
): Entry[] {
  return entries.filter((entry) => {
    const due = calendarDue(trigger, entry);
    return due !== null && due > from && due <= to && entryMatches(trigger, entry);
  });
}

/**
 * The notebooks a calendar entry is about: those whose title shares a word
 * of four letters or more with it ("Biology exam" and "Biology 201").
 */
export function notebooksForEntry<Notebook extends { id: string; title: string }>(
  entry: Pick<CalendarEntry, "title">,
  notebooks: readonly Notebook[],
): Notebook[] {
  const words = (text: string) =>
    new Set(
      text
        .toLocaleLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((word) => word.length >= 4),
    );
  const wanted = words(entry.title);
  return notebooks.filter((notebook) => [...words(notebook.title)].some((w) => wanted.has(w)));
}
