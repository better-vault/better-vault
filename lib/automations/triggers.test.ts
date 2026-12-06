import { describe, expect, it } from "vitest";
import {
  calendarDue,
  calendarFires,
  latestScheduled,
  nextScheduled,
  notebooksForEntry,
  parseTime,
  sourceCounts,
} from "./triggers";

// Sunday 6 December 2026, in local time.
const at = (day: number, hours = 0, minutes = 0) =>
  new Date(2026, 11, day, hours, minutes).getTime();

describe("schedules", () => {
  const sundays = { kind: "schedule" as const, days: [0], time: "19:00" };
  const daily = { kind: "schedule" as const, days: [], time: "7:30" };

  it("reads times, falling back to nine", () => {
    expect(parseTime("7:30")).toEqual([7, 30]);
    expect(parseTime("soon")).toEqual([9, 0]);
  });

  it("finds the latest time it was due, once, however long the app was closed", () => {
    expect(latestScheduled(sundays, at(6, 18), at(6, 20))).toBe(at(6, 19));
    expect(latestScheduled(sundays, at(6, 19), at(6, 20))).toBeNull();
    // Closed for three weeks: one run, for the last Sunday.
    expect(latestScheduled(sundays, at(1) - 21 * 86_400_000, at(7, 9))).toBe(at(6, 19));
    expect(latestScheduled(daily, at(6, 8), at(7, 8))).toBe(at(7, 7, 30));
  });

  it("knows when it runs next", () => {
    expect(nextScheduled(sundays, at(6, 20))).toBe(at(13, 19));
    expect(nextScheduled(daily, at(6, 6))).toBe(at(6, 7, 30));
  });
});

describe("sources", () => {
  it("counts the sources the trigger waits for", () => {
    const pdf = { kind: "pdf" as const };
    const video = { kind: "youtube" as const };
    const page = { kind: "url" as const };
    expect(sourceCounts({ kind: "source", sources: "pdf" }, pdf)).toBe(true);
    expect(sourceCounts({ kind: "source", sources: "pdf" }, video)).toBe(false);
    expect(sourceCounts({ kind: "source", sources: "link" }, page)).toBe(true);
    expect(sourceCounts({ kind: "source", sources: "video" }, page)).toBe(false);
    expect(sourceCounts({ kind: "source", sources: "any" }, page)).toBe(true);
  });
});

describe("calendar", () => {
  const exams = { kind: "calendar" as const, daysBefore: 2, match: "exam" };
  const entries = [
    { title: "Biology exam", start: "2026-12-10" },
    { title: "Dentist", start: "2026-12-10" },
    { title: "History exam", start: new Date(2026, 11, 20, 14).toISOString() },
  ];

  it("is due in the morning, days before the entry", () => {
    expect(calendarDue(exams, entries[0])).toBe(at(8, 8));
    expect(calendarDue(exams, entries[2])).toBe(at(18, 8));
  });

  it("fires for matching entries due in the window", () => {
    expect(calendarFires(exams, entries, at(8, 7), at(8, 9)).map((e) => e.title)).toEqual([
      "Biology exam",
    ]);
    expect(calendarFires(exams, entries, at(8, 9), at(9))).toEqual([]);
  });

  it("finds the notebooks an entry is about", () => {
    const notebooks = [
      { id: "a", title: "Biology 201" },
      { id: "b", title: "Learning Rust" },
    ];
    expect(notebooksForEntry(entries[0], notebooks).map((n) => n.id)).toEqual(["a"]);
  });
});
