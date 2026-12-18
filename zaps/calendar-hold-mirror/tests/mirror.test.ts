// Run with: node --experimental-strip-types zaps/calendar-hold-mirror/tests/mirror.test.ts
import {
  calendarFromHtmlLink,
  holdMatches,
  isBrandNew,
  isHold,
  planHolds,
  timedValue,
  type Rule,
  type Settings,
} from "../src/lib/mirror.ts";

let failed = 0;
const eq = (actual: unknown, expected: unknown, label: string) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : ` (got ${JSON.stringify(actual)})`}`);
};

const link = (eventId: string, calendarId: string) =>
  `https://www.google.com/calendar/event?eid=${Buffer.from(`${eventId} ${calendarId}`).toString("base64url")}`;

const rules: Rule[] = [
  { from: "work", to: "side", holdTitle: "HOLD: Work" },
  { from: "side", to: "work", holdTitle: "HOLD: Side" },
  { from: "side", to: "family", holdTitle: "In a meeting", onlyIfStartsOutside: { from: "09:30", to: "14:30" } },
];
const settings: Settings = { timeZone: "America/Winnipeg", skipAllDay: true, skipFree: true, skipDeclined: true };
const now = Date.parse("2026-12-14T12:00:00Z");

const meeting = (over: Record<string, unknown> = {}) => ({
  id: "abc123",
  status: "confirmed",
  summary: "Pat + Lee",
  start: { dateTime: "2026-12-16T12:45:00-06:00" },
  end: { dateTime: "2026-12-16T13:30:00-06:00" },
  ...over,
});

// --- which calendar an event came from ---
eq(calendarFromHtmlLink(link("abc", "me@example.com")), "me@example.com", "calendar is read from the event link");
eq(calendarFromHtmlLink(link("abc", "xyz@g")), "xyz" + "@group.calendar.google.com", "shortened group calendar ids are expanded");
eq(calendarFromHtmlLink(link("abc", "pat@m")), "pat" + "@gmail.com", "shortened gmail ids are expanded");
eq(calendarFromHtmlLink("not a url"), null, "bad links give null");

// --- holds are never copied ---
eq(isHold({ extendedProperties: { private: { mirrorOf: "x|y" } } }, rules), true, "tagged holds are recognised");
eq(isHold({ summary: "HOLD: Side" }, rules), true, "older untagged holds are recognised by title");
eq(isHold({ summary: "Holding pattern" }, rules), false, "normal events are not holds");
eq(planHolds(meeting({ summary: "hold: work" }), "work", rules, settings, now), null, "a hold on the source calendar is skipped");

// --- new / changed events ---
eq(
  planHolds(meeting(), "work", rules, settings, now),
  [{ rule: rules[0], want: { title: "HOLD: Work", start: "2026-12-16T12:45:00-06:00", end: "2026-12-16T13:30:00-06:00" } }],
  "a work meeting asks for one hold on the side calendar",
);
const sidePlans = planHolds(meeting(), "side", rules, settings, now)!;
eq(sidePlans.map((p) => (p.want ? "hold" : (p as any).reason)), ["hold", "inside-hours"], "midday side meeting: work hold yes, family no");
const early = planHolds(meeting({ start: { dateTime: "2026-12-16T08:00:00-06:00" }, end: { dateTime: "2026-12-16T08:30:00-06:00" } }), "side", rules, settings, now)!;
eq(early.map((p) => (p.want ? "hold" : "none")), ["hold", "hold"], "early side meeting also blocks the family calendar");
const late = planHolds(meeting({ start: { dateTime: "2026-12-16T15:00:00-06:00" }, end: { dateTime: "2026-12-16T15:30:00-06:00" } }), "side", rules, settings, now)!;
eq(late.map((p) => (p.want ? "hold" : "none")), ["hold", "hold"], "late side meeting also blocks the family calendar");

// --- reasons to have no hold ---
const reason = (over: Record<string, unknown>) => (planHolds(meeting(over), "work", rules, settings, now)![0] as any).reason;
eq(reason({ status: "cancelled" }), "cancelled", "cancelled events remove their hold");
eq(reason({ transparency: "transparent" }), "marked-free", "events marked free have no hold");
eq(reason({ attendees: [{ self: true, responseStatus: "declined" }] }), "declined", "declined events have no hold");
eq(reason({ start: { date: "2026-12-16" }, end: { date: "2026-12-17" } }), "all-day", "all-day events have no hold");
eq(
  reason({ start: { date: "2026-12-16", dateTime: "2026-12-16" }, end: { date: "2026-12-17", dateTime: "2026-12-17" } }),
  "all-day",
  "all-day events from the Zapier trigger (bare date in dateTime) have no hold",
);
eq(timedValue({ dateTime: "2026-12-16" }), null, "a bare date is not a time");
eq(timedValue({ dateTime: "2026-12-16T12:45:00-06:00" }), "2026-12-16T12:45:00-06:00", "a full dateTime is kept");

// --- costs nothing ---
eq(planHolds(meeting({ start: { dateTime: "2026-12-01T10:00:00-06:00" }, end: { dateTime: "2026-12-01T11:00:00-06:00" } }), "work", rules, settings, now), null, "past events are skipped");
eq(planHolds(meeting(), "family", rules, settings, now), null, "events on a calendar nothing copies from are skipped");
const deleted = { id: "gone", status: "cancelled", start: { dateTime: "1999-12-31T18:00:00-06:00" }, end: { dateTime: "2000-01-01T18:00:00-06:00" } };
eq((planHolds(deleted, "work", rules, settings, now)![0] as any).reason, "cancelled", "fully deleted events (placeholder 1999 date) still remove holds");

// --- brand new vs edited ---
eq(isBrandNew({ status: "confirmed", created: "2026-12-14T10:00:00.000Z", updated: "2026-12-14T10:00:02.000Z" }), true, "just-created events are brand new");
eq(isBrandNew({ status: "confirmed", created: "2026-09-28T13:15:29.000Z", updated: "2026-12-14T18:58:54.363Z" }), false, "edited events are not brand new");

// --- hold already right? ---
const want = { title: "HOLD: Work", start: "2026-12-16T12:45:00-06:00", end: "2026-12-16T13:30:00-06:00" };
eq(holdMatches({ summary: "HOLD: Work", start: { dateTime: "2026-12-16T18:45:00Z" }, end: { dateTime: "2026-12-16T19:30:00Z" } }, want), true, "same times in another zone match");
eq(holdMatches({ summary: "HOLD: Work", start: { dateTime: "2026-12-16T19:00:00Z" }, end: { dateTime: "2026-12-16T19:30:00Z" } }, want), false, "moved meeting needs an update");

if (failed) {
  console.error(`\n${failed} test(s) failed`);
  process.exit(1);
}
