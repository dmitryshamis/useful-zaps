// ─────────────────────────────────────────────────────────────
//  Your settings. Your AI assistant fills these in with you: see SKILL.md.
//  Each REPLACE_… value is set per person; its comment says how to find it.
//  The other values are defaults you can keep.
// ─────────────────────────────────────────────────────────────
import type { CalendarRef, Rule, Settings } from "./lib/mirror.ts";

/** Every calendar involved, by a short name of your choice. Ask the user which calendars to keep in
 *  step, list the calendars on each of their Google Calendar connections, and confirm each by name.
 *  `id` is the calendar ID (a main calendar's ID is its email address). `connection` is an alias
 *  bound to the Google account that owns that calendar. Add or remove entries to match the user. */
export const CALENDARS: Record<string, CalendarRef> = {
  work: { id: "REPLACE_WORK_CALENDAR_ID", connection: "calendar_work" },
  side: { id: "REPLACE_SIDE_CALENDAR_ID", connection: "calendar_side" },
  family: { id: "REPLACE_FAMILY_CALENDAR_ID", connection: "calendar_personal" },
};

/** Which calendar's events block time on which other calendar. Ask the user, pair by pair, and
 *  rewrite this list from their answers; these three are only an example. */
export const RULES: Rule[] = [
  { from: "work", to: "side", holdTitle: "HOLD: Work" },
  { from: "side", to: "work", holdTitle: "HOLD: Side" },
  // Only meetings outside the core of the day show up on the family calendar.
  { from: "side", to: "family", holdTitle: "In a meeting", onlyIfStartsOutside: { from: "09:30", to: "14:30" } },
];

export const SETTINGS: Settings = {
  /** Ask the user, or read it from their main calendar's settings: the IANA time zone for the
   *  hours in onlyIfStartsOutside. */
  timeZone: "REPLACE_TIME_ZONE",
  /** All-day events don't block time. */
  skipAllDay: true,
  /** Events marked "Free" don't block time. */
  skipFree: true,
  /** Events you declined don't block time (and their hold is removed). */
  skipDeclined: true,
};
