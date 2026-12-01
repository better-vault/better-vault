import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { NibEmpty } from "@/components/nib/nib-empty";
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
import { hour12Of, useCalendarSettings } from "@/lib/calendar/settings";
import { CALENDAR_RELOAD, refreshStaleSubscriptions } from "@/lib/calendar/subscriptions";
import { calendarStore } from "@/lib/db/calendar";
import type { CalendarEntry } from "@/lib/db/types";

/**
 * The calendar, drawn by kloq (components/kloq): drag on the grid to add an
 * entry, double-click for quick add, drag or pull an edge to change one.
 * Entries are saved in the app's store; kloq's own ⌘K and design mode are
 * off, so the app's command palette keeps ⌘K. Preferences come from
 * Settings → Calendar, and subscribed calendars refresh when it opens.
 */
export default function CalendarView() {
  const settings = useCalendarSettings();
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
        key={revision}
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
  if (!isWeek || hasEvents) return null;

  return (
    <NibEmpty
      pose="sleep"
      size="s"
      layout="inline"
      title={t("calendar.emptyWeek")}
      text={t("calendar.emptyWeekBody")}
      className="pointer-events-none absolute end-5 bottom-5 z-10 w-auto max-w-96 rounded-[1.75rem] bg-pad px-6 py-4 text-on-pad"
      imageClassName="h-24 max-w-32"
    />
  );
}
