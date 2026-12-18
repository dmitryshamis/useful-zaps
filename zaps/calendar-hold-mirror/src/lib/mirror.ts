// Decides which holds an event should have. No app calls here, so it can be tested on its own.

export type CalendarRef = { id: string; connection: string };

export type Rule = {
  /** Key in CALENDARS of the calendar whose events are copied. */
  from: string;
  /** Key in CALENDARS of the calendar that gets the hold. */
  to: string;
  /** Title of the hold event. */
  holdTitle: string;
  /** Only copy events that start before `from` or after `to` (24h "HH:MM", in SETTINGS.timeZone). */
  onlyIfStartsOutside?: { from: string; to: string };
  /** Only copy events whose title contains this text (case ignored). */
  onlyIfTitleContains?: string;
};

export type Settings = {
  timeZone: string;
  skipAllDay: boolean;
  skipFree: boolean;
  skipDeclined: boolean;
};

export type CalendarEvent = {
  id?: string | null;
  status?: string | null;
  summary?: string | null;
  htmlLink?: string | null;
  created?: string | null;
  updated?: string | null;
  transparency?: string | null;
  eventType?: string | null;
  start?: { dateTime?: string | null; date?: string | null; timeZone?: string | null } | null;
  end?: { dateTime?: string | null; date?: string | null; timeZone?: string | null } | null;
  attendees?: { self?: boolean | null; responseStatus?: string | null }[] | null;
  extendedProperties?: { private?: Record<string, string> | null } | null;
};

/** The private property that marks a hold this Zap made, and says which event it copies. */
export const MIRROR_KEY = "mirrorOf";

export type HoldPlan =
  | { rule: Rule; want: { title: string; start: string; end: string } }
  | { rule: Rule; want: null; reason: string };

/** Google encodes "<event id> <calendar id>" in the eid of every event link. */
export function calendarFromHtmlLink(htmlLink: string | null | undefined): string | null {
  if (!htmlLink) return null;
  let eid: string | null = null;
  try {
    eid = new URL(htmlLink).searchParams.get("eid");
  } catch {
    return null;
  }
  if (!eid) return null;
  const decoded = Buffer.from(eid, "base64url").toString("utf8");
  const calendar = decoded.split(" ")[1]?.trim();
  if (!calendar) return null;
  // Google shortens two common calendar domains inside eids.
  if (calendar.endsWith("@g")) return calendar.slice(0, -2) + "@group.calendar.google.com";
  if (calendar.endsWith("@m")) return calendar.slice(0, -2) + "@gmail.com";
  return calendar;
}

export function mirrorKey(sourceCalendarId: string, eventId: string): string {
  return `${sourceCalendarId}|${eventId}`;
}

/**
 * The start or end time of a timed event, or null for an all-day one. The Zapier trigger fills
 * dateTime with the bare date ("2026-12-18") for all-day events, so a value with no time part
 * counts as no time.
 */
export function timedValue(d: { dateTime?: string | null } | null | undefined): string | null {
  const v = d?.dateTime ?? null;
  return v && v.includes("T") ? v : null;
}

/** True for holds: ones this Zap tagged, or older ones recognised by their exact title. */
export function isHold(event: CalendarEvent, rules: Rule[]): boolean {
  if (event.extendedProperties?.private?.[MIRROR_KEY]) return true;
  const title = (event.summary ?? "").trim().toLowerCase();
  return !!title && rules.some((r) => r.holdTitle.trim().toLowerCase() === title);
}

/** Fully deleted events come back with a placeholder start in 1999/2000 and no title. */
export function isPlaceholderDeletion(event: CalendarEvent): boolean {
  const start = event.start?.dateTime ?? event.start?.date ?? "";
  return event.status === "cancelled" && (!start || Number(start.slice(0, 4)) < 2001);
}

/** Brand-new events (created and last updated within a few seconds) can't have a hold yet. */
export function isBrandNew(event: CalendarEvent): boolean {
  if (event.status === "cancelled" || !event.created || !event.updated) return false;
  return Math.abs(Date.parse(event.updated) - Date.parse(event.created)) < 10_000;
}

export function localTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(Date.parse(iso));
}

/**
 * What every rule for this event's calendar wants: a hold with these times, or no hold.
 * Returns null when nothing needs doing at all (not from a mirrored calendar, a hold itself, or
 * already over), so the run costs no tasks.
 */
export function planHolds(
  event: CalendarEvent,
  sourceKey: string,
  rules: Rule[],
  settings: Settings,
  nowMs: number,
): HoldPlan[] | null {
  const mine = rules.filter((r) => r.from === sourceKey);
  if (!mine.length || !event.id || isHold(event, rules)) return null;

  const placeholder = isPlaceholderDeletion(event);
  const endIso = event.end?.dateTime ?? event.end?.date ?? null;
  if (!placeholder && endIso && Date.parse(endIso) < nowMs) return null;

  const start = timedValue(event.start);
  const end = timedValue(event.end);

  const commonReason = (() => {
    if (event.status === "cancelled") return "cancelled";
    if (!start || !end) return settings.skipAllDay ? "all-day" : null;
    if (settings.skipFree && event.transparency === "transparent") return "marked-free";
    if (event.eventType === "workingLocation" || event.eventType === "birthday") return "not-a-meeting";
    const me = (event.attendees ?? []).find((a) => a.self);
    if (settings.skipDeclined && me?.responseStatus === "declined") return "declined";
    return null;
  })();

  return mine.map((rule): HoldPlan => {
    if (commonReason) return { rule, want: null, reason: commonReason };
    if (!start || !end) return { rule, want: null, reason: "all-day" };
    if (rule.onlyIfTitleContains) {
      const t = (event.summary ?? "").toLowerCase();
      if (!t.includes(rule.onlyIfTitleContains.toLowerCase())) {
        return { rule, want: null, reason: "title-does-not-match" };
      }
    }
    if (rule.onlyIfStartsOutside) {
      const t = localTime(start, settings.timeZone);
      const { from, to } = rule.onlyIfStartsOutside;
      if (t >= from && t <= to) return { rule, want: null, reason: "inside-hours" };
    }
    return { rule, want: { title: rule.holdTitle, start, end } };
  });
}

/** Whether an existing hold already matches what we want. */
export function holdMatches(
  hold: { summary?: string | null; start?: { dateTime?: string | null } | null; end?: { dateTime?: string | null } | null },
  want: { title: string; start: string; end: string },
): boolean {
  const same = (a?: string | null, b?: string) => !!a && !!b && Date.parse(a) === Date.parse(b);
  return hold.summary === want.title && same(hold.start?.dateTime, want.start) && same(hold.end?.dateTime, want.end);
}
