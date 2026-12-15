// ─────────────────────────────────────────────────────────────
//  Your settings. This is the only file you need to edit.
// ─────────────────────────────────────────────────────────────
import type { CalendarRef, Rule, Settings } from "./lib/mirror.ts";

/** Every calendar involved, by a short name of your choice. `id` is the calendar ID (Google Calendar
 *  → Settings → the calendar → "Integrate calendar" → Calendar ID; for your main calendar it's your
 *  email address; a shared calendar's ID ends in group.calendar.google.com). `connection` is the alias you map to the Google account that owns it. */
export const CALENDARS: Record<string, CalendarRef> = {
  work: { id: "you@example.com", connection: "calendar_work" },
  side: { id: "you@acme.com", connection: "calendar_side" },
  family: { id: "YOUR_FAMILY_CALENDAR_ID", connection: "calendar_personal" },
};

/** Which calendar's events block time on which other calendar. */
export const RULES: Rule[] = [
  { from: "work", to: "side", holdTitle: "HOLD: Work" },
  { from: "side", to: "work", holdTitle: "HOLD: Side" },
  // Only meetings outside the core of the day show up on the family calendar.
  { from: "side", to: "family", holdTitle: "In a meeting", onlyIfStartsOutside: { from: "09:30", to: "14:30" } },
];

export const SETTINGS: Settings = {
  /** Time zone for the hours in onlyIfStartsOutside (IANA name). */
  timeZone: "America/New_York",
  /** All-day events don't block time. */
  skipAllDay: true,
  /** Events marked "Free" don't block time. */
  skipFree: true,
  /** Events you declined don't block time (and their hold is removed). */
  skipDeclined: true,
};
