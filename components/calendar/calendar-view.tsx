import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { Icon } from "@/components/icon";
import { NibEmpty } from "@/components/nib/nib-empty";
import { Button } from "@/components/panelui/button";
import {
  Kloq,
  KloqNav,
  KloqToolbar,
  filterVisibleEvents,
  projectEvents,
  useCalendarSources,
  useKloq,
  useKloqSettings,
  useKloqStore,
  type CalEvent,
  type PersistenceAdapter,
} from "@/components/kloq";
import { toTime } from "@/lib/calendar/entries";
import { hour12Of, useCalendarSettings } from "@/lib/calendar/settings";
import { CALENDAR_RELOAD, refreshStaleSubscriptions } from "@/lib/calendar/subscriptions";
import { calendarStore } from "@/lib/db/calendar";
import type { CalendarEntry } from "@/lib/db/types";

// The empty week's hint, once closed, stays closed on this device.
const HINT = "better-vault:calendar-hint-closed";
function hintDismissed(): boolean {
  try {
    return window.localStorage.getItem(HINT) === "1";
  } catch {
    return false;
  }
}
function dismissHint() {
  try {
    window.localStorage.setItem(HINT, "1");
  } catch {
    // It shows again next time.
  }
}

/**
 * The calendar, drawn by kloq (components/kloq): drag on the grid to add an
 * entry, double-click for quick add, drag or pull an edge to change one.
 * Entries are saved in the app's store; kloq's own ⌘K and design mode are
 * off, so the app's command palette keeps ⌘K. Preferences come from
 * Settings → Calendar, and subscribed calendars refresh when it opens.
 */
export default function CalendarView() {
  const settings = useCalendarSettings();
  // `?date=2026-12-31` opens on that day (a bot's "Open day"); today otherwise.
  const [params] = useSearchParams();
  const wanted = toTime(params.get("date") ?? "");
  // kloq loads entries once; a new key reloads it after a subscription changes them.
  const [revision, setRevision] = useState(0);
  const [loadedRevision, setLoadedRevision] = useState(-1);

  useEffect(() => {
    const reload = () => setRevision((value) => value + 1);
    window.addEventListener(CALENDAR_RELOAD, reload);
    void refreshStaleSubscriptions();
    return () => window.removeEventListener(CALENDAR_RELOAD, reload);
  }, []);

  const persistence = useMemo<PersistenceAdapter>(
    () => ({
      load: async () => {
        const events = (await calendarStore.load()) as unknown as CalEvent[];
        setLoadedRevision((loaded) => Math.max(loaded, revision));
        return events;
      },
      save: (events) => {
        void calendarStore.save(events as unknown as CalendarEntry[]);
      },
    }),
    [revision],
  );
  if (!settings) return null;
  return (
    <div className="relative h-full min-h-0">
      <Kloq
        key={`${revision}:${wanted}`}
        defaultDate={Number.isNaN(wanted) ? undefined : new Date(wanted)}
        defaultEvents={[]}
        persistence={persistence}
        storage="better-vault-calendar"
        commandPalette={false}
        designMode={false}
        weekStartsOn={settings.weekStartsOn}
        defaultView={settings.defaultView}
        hour12={hour12Of(settings.timeFormat)}
        showWeekNumbers={settings.weekNumbers}
        workingHours={settings.workingHours}
      >
        {/* Only the navigation: kloq's "Restore sample events" would replace the user's entries. */}
        <KloqToolbar>
          <KloqNav />
        </KloqToolbar>
        {loadedRevision === revision ? <EmptyWeek /> : null}
      </Kloq>
    </div>
  );
}

/** An overlay on the visible week. Calendar gestures pass through it. */
function EmptyWeek() {
  const { t } = useTranslation("home");
  const { ready, view, viewSetting } = useKloq();
  const store = useKloqStore();
  const events = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const { sources } = useCalendarSources();
  const { dayStartMin, dayEndMin, displayZone } = useKloqSettings();
  const isWeek = ready && viewSetting === "week";
  const hasEvents = useMemo(
    () =>
      isWeek &&
      projectEvents(filterVisibleEvents(events, sources), view, {
        dayStartMin,
        dayEndMin,
        timeZone: displayZone,
      }).all.length > 0,
    [isWeek, events, sources, view, dayStartMin, dayEndMin, displayZone],
  );
  const [dismissed, setDismissed] = useState(hintDismissed);
  if (!isWeek || hasEvents || dismissed) return null;

  return (
    <div className="theme-light pointer-events-none absolute end-5 bottom-5 z-10 max-w-[calc(100%-2.5rem)] rounded-[1.75rem] bg-pad text-on-pad">
      <NibEmpty
        pose="sleep"
        size="s"
        layout="inline"
        title={t("calendar.emptyWeek")}
        text={t("calendar.emptyWeekBody")}
        className="w-auto max-w-96 py-4 ps-6 pe-14"
        imageClassName="h-24 max-w-32"
      />
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={t("calendar.dismiss")}
        title={t("calendar.dismiss")}
        className="pointer-events-auto absolute end-3 top-3 rounded-full text-on-pad hover:not-disabled:bg-pad-deep"
        onClick={() => {
          dismissHint();
          setDismissed(true);
        }}
      >
        <Icon icon={Cancel01Icon} size={16} />
      </Button>
    </div>
  );
}
