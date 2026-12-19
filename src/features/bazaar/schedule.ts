/**
 * The Live Bazaar timetable — mirrors backend/src/modules/bazaar/bazaar-schedule.ts. Used only
 * so the home page can always show a countdown, even before (or without) the server's answer;
 * whenever the server has answered, its times win.
 *
 * Normally Wednesdays and Fridays at 12:00 and 18:00 Lagos time. A special week replaces that
 * for every day from its `from` to its `to` (Lagos dates, inclusive). Lagos is UTC+1 all year.
 */
export const BAZAAR_TIME_ZONE = 'Africa/Lagos';
const WEEKDAYS = [3, 5];
const HOURS = [12, 18];
const SPECIAL_WEEKS = [
  // Christmas week: every weekday at 6pm, Monday 21 – Friday 25 December 2026.
  { from: '2026-12-21', to: '2026-12-27', weekdays: [1, 2, 3, 4, 5], hours: [18] },
];
const OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** How long a session stays open by default (the admin can change it on the server). */
export const DEFAULT_SESSION_MINUTES = 60;

/** Local start hours on the local day starting at `day` (ms, already in Lagos time). */
function hoursOn(day: number): number[] {
  const date = new Date(day).toISOString().slice(0, 10);
  const rules = SPECIAL_WEEKS.find((week) => date >= week.from && date <= week.to) ?? {
    weekdays: WEEKDAYS,
    hours: HOURS,
  };
  return rules.weekdays.includes(new Date(day).getUTCDay()) ? rules.hours : [];
}

/** Slot start times (ms) from the local day containing `from`, for `days` days. */
function slotsFrom(from: number, days: number): number[] {
  const local = new Date(from + OFFSET_MS);
  const dayStart = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const slots: number[] = [];
  for (let d = -1; d <= days; d += 1) {
    const day = dayStart + d * DAY_MS;
    for (const hour of hoursOn(day)) slots.push(day + hour * OFFSET_MS - OFFSET_MS);
  }
  return slots;
}

/** Start of the next session strictly after `now`. */
export function nextBazaarStart(now: number): number {
  return slotsFrom(now, 15).find((slot) => slot > now)!;
}

/** Start of the session running at `now` by the timetable, if any. */
export function runningBazaarStart(now: number, minutes = DEFAULT_SESSION_MINUTES): number | null {
  return slotsFrom(now, 0).find((slot) => slot <= now && now < slot + minutes * 60_000) ?? null;
}
