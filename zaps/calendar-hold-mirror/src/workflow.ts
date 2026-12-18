import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";
import { CALENDARS, RULES, SETTINGS } from "./config.ts";
import {
  MIRROR_KEY,
  calendarFromHtmlLink,
  holdMatches,
  isBrandNew,
  mirrorKey,
  planHolds,
  timedValue,
  type CalendarRef,
} from "./lib/mirror.ts";

const sdk = createZapierSdk();

// Deploy this once per source calendar per trigger: Google Calendar "New or Updated Event" and
// "Event Cancelled" (see zap.json). The code works out which calendar an event came from itself.
const DateSchema = z
  .object({
    dateTime: z.string().nullable().optional(),
    date: z.string().nullable().optional(),
    timeZone: z.string().nullable().optional(),
  })
  .loose()
  .nullable()
  .optional();

const InputSchema = z
  .object({
    id: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
    htmlLink: z.string().nullable().optional(),
    created: z.string().nullable().optional(),
    updated: z.string().nullable().optional(),
    transparency: z.string().nullable().optional(),
    eventType: z.string().nullable().optional(),
    start: DateSchema,
    end: DateSchema,
    attendees: z
      .array(
        z
          .object({
            self: z.boolean().nullable().optional(),
            responseStatus: z.string().nullable().optional(),
          })
          .loose(),
      )
      .nullable()
      .optional(),
    extendedProperties: z
      .object({ private: z.record(z.string(), z.string()).nullable().optional() })
      .loose()
      .nullable()
      .optional(),
  })
  .loose();

type Hold = {
  id: string;
  summary?: string;
  start?: { dateTime?: string };
  end?: { dateTime?: string };
  extendedProperties?: { private?: Record<string, string> };
};

const API = "https://www.googleapis.com/calendar/v3/calendars";

async function calendarApi(cal: CalendarRef, path: string, init: { method: string; body?: unknown } = { method: "GET" }) {
  const response = await sdk.fetch(`${API}/${encodeURIComponent(cal.id)}${path}`, {
    connection: cal.connection,
    method: init.method,
    headers: init.body ? { "Content-Type": "application/json" } : undefined,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  if (response.status === 404 || response.status === 410) return null; // already gone
  if (!response.ok) {
    throw new Error(`Google Calendar ${init.method} ${path} returned ${response.status}: ${await response.text()}`);
  }
  return response.status === 204 ? {} : response.json();
}

/** Holds this Zap tagged for the event, plus (if none) an untagged older hold at the same time. */
async function findHolds(cal: CalendarRef, key: string, holdTitle: string, start?: string | null, end?: string | null) {
  const tagged = await calendarApi(
    cal,
    `/events?${new URLSearchParams({ privateExtendedProperty: `${MIRROR_KEY}=${key}`, showDeleted: "false", maxResults: "10" })}`,
  );
  const items = ((tagged as any)?.items ?? []) as Hold[];
  if (items.length || !start || !end) return items;

  const legacy = await calendarApi(
    cal,
    `/events?${new URLSearchParams({ q: holdTitle, timeMin: start, timeMax: end, singleEvents: "true", maxResults: "10" })}`,
  );
  return (((legacy as any)?.items ?? []) as Hold[]).filter(
    (h) =>
      !h.extendedProperties?.private?.[MIRROR_KEY] &&
      h.summary === holdTitle &&
      Date.parse(h.start?.dateTime ?? "") === Date.parse(start) &&
      Date.parse(h.end?.dateTime ?? "") === Date.parse(end),
  );
}

function holdBody(key: string, want: { title: string; start: string; end: string }) {
  return {
    summary: want.title,
    start: { dateTime: want.start, timeZone: SETTINGS.timeZone },
    end: { dateTime: want.end, timeZone: SETTINGS.timeZone },
    transparency: "opaque",
    reminders: { useDefault: false, overrides: [] },
    extendedProperties: { private: { [MIRROR_KEY]: key } },
  };
}

export default defineDurable({
  name: "calendar-hold-mirror",
  inputSchema: InputSchema,
  run: async (ctx, rawInput) => {
    const event = InputSchema.parse(rawInput);

    const sourceCalendarId = calendarFromHtmlLink(event.htmlLink);
    const sourceKey = Object.keys(CALENDARS).find((k) => CALENDARS[k].id === sourceCalendarId);
    if (!sourceKey || !event.id) {
      return { skipped: true, reason: "not-a-mirrored-calendar", calendar: sourceCalendarId };
    }

    const nowMs = await ctx.step("capture-now", async () => Date.now());
    const plans = planHolds(event as any, sourceKey, RULES, SETTINGS, nowMs);
    if (!plans) return { skipped: true, reason: "nothing-to-do", event: event.summary ?? event.id };

    const key = mirrorKey(CALENDARS[sourceKey].id, event.id);
    const brandNew = isBrandNew(event as any);
    // Holds made before this Zap carry no tag; they're found by title at the event's time.
    const eventStart = timedValue(event.start);
    const eventEnd = timedValue(event.end);

    const results = await Promise.all(
      plans.map(async (plan) => {
        const target = CALENDARS[plan.rule.to];
        const label = plan.rule.to;

        if (plan.want && brandNew) {
          await ctx.step(`create-hold-${label}`, async () =>
            calendarApi(target, "/events?sendUpdates=none", { method: "POST", body: holdBody(key, plan.want!) }),
          );
          return { calendar: label, did: "created" };
        }

        const holds = await ctx.step(`find-hold-${label}`, async () =>
          findHolds(target, key, plan.rule.holdTitle, eventStart, eventEnd),
        );

        if (!plan.want) {
          for (const [i, hold] of holds.entries()) {
            await ctx.step(`remove-hold-${label}-${i}`, async () =>
              calendarApi(target, `/events/${encodeURIComponent(hold.id)}?sendUpdates=none`, { method: "DELETE" }),
            );
          }
          return { calendar: label, did: holds.length ? "removed" : "nothing", reason: plan.reason };
        }

        const [first, ...extras] = holds;
        for (const [i, hold] of extras.entries()) {
          await ctx.step(`remove-duplicate-hold-${label}-${i}`, async () =>
            calendarApi(target, `/events/${encodeURIComponent(hold.id)}?sendUpdates=none`, { method: "DELETE" }),
          );
        }
        if (first && holdMatches(first, plan.want)) return { calendar: label, did: "already-right" };
        if (first) {
          await ctx.step(`update-hold-${label}`, async () =>
            calendarApi(target, `/events/${encodeURIComponent(first.id)}?sendUpdates=none`, {
              method: "PATCH",
              body: holdBody(key, plan.want!),
            }),
          );
          return { calendar: label, did: "updated" };
        }
        await ctx.step(`create-hold-${label}`, async () =>
          calendarApi(target, "/events?sendUpdates=none", { method: "POST", body: holdBody(key, plan.want!) }),
        );
        return { calendar: label, did: "created" };
      }),
    );

    return { event: event.summary ?? event.id, from: sourceKey, holds: results };
  },
});
