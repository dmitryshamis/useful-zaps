---
name: calendar-hold-mirror
description: Build Next Gen Zaps on Zapier that block time across someone's Google calendars: each meeting on one calendar gets a busy hold on their other calendars, moved or removed when the meeting changes. Use when someone works across two or more Google accounts (several jobs or clients, work and family) and people keep booking over their meetings. Walks the user through every setting.
license: MIT
---

# Calendar Hold Mirror

The Zap's code is at https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/calendar-hold-mirror. If this skill was installed on its own, read the files there.

## What it does

When an event is created, moved or cancelled on a source calendar, the Zap creates, moves or removes a matching busy hold on each target calendar, following the user's rules:

- Holds are private, marked busy, have no reminders and send no invites.
- Each hold is tagged with the event it mirrors, so it's never mirrored back and never duplicated.
- All-day, "free" and declined events are skipped by default. A rule can also apply only outside certain hours, or only to events whose title contains a word.

## Ask the user

Set this up *with* the user. Never hand them `config.ts` to fill in.

- Ask one thing at a time, in plain words. Say why a question matters when it isn't obvious.
- Look IDs up yourself with the user's own Zapier connections, then confirm by name ("I found a channel called #content-ideas. Is that the one?"). Never ask them to paste an ID you can find.
- If something doesn't exist yet (a channel, a property, a doc), offer to create it, and only do it once they say yes.
- If an app has more than one connected account, ask which one to use. Never take the default.
- Before building, show a short summary of every answer and get a yes.

Work through it as a conversation, not a form:

1. **Calendars.** "Which calendars should know about each other?" List the calendars on each of their Google Calendar connections, and fill `CALENDARS` with a short name, the calendar ID and an alias for the account that owns it (`REPLACE_…_CALENDAR_ID`). Use as many entries as they need.
2. **Rules.** For each pair, ask: "When something lands on *A*, should *B* show you as busy?" Then ask what the hold should be called on *B* (e.g. "Busy" or "HOLD: Client work"). Ask only if it fits: should it apply only outside certain hours (`onlyIfStartsOutside`, e.g. a family calendar that only needs meetings outside the school run), or only to events whose title contains a word (`onlyIfTitleContains`)? Rewrite `RULES` from their answers.
3. **`REPLACE_TIME_ZONE`:** read it from their main calendar's settings and confirm.
4. **Skips:** confirm the defaults (skip all-day, free and declined events).

Read the rules back in plain words ("Meetings on Work will show as 'HOLD: Work' on Side…") before building.

## Build it

Build with Zapier MCP. If the Zapier tools aren't available, help the user connect Zapier MCP first ([zapier.com/mcp](https://zapier.com/mcp) has the steps for Claude, ChatGPT, Cursor and others), then carry on.

1. Load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it.
2. **Files.** Zapier keeps a workflow's files flat. Publish `src/workflow.ts` as `workflow.ts`, `src/config.ts` as `config.ts` (with every `REPLACE_…` value filled in) and each `src/lib/<name>.ts` as `lib/<name>.ts`. Leave the imports as they are, and send every file on each update.
3. **Trigger.** Set it from `zap.json`, filling in its `REPLACE_…` values. For `selected_api`, call `search_triggers` with the app, find the row whose `key` matches the trigger's `action`, and use `<app_key>@<app_version>` from it.
4. **Connections.** Bind each alias under `connections` in `zap.json`, and the trigger, to the accounts the user chose.
5. Create the workflow as private. Test it as a draft (below). Publish it and turn it on only once the test passes and the user says to.
6. **Two Zaps per source calendar.** For every calendar that is a `from` in `RULES`, build two Zaps from the same files: one on Google Calendar `event_updated` (with `expand_recurring: true`) and one on `event_cancelled`. Set `REPLACE_SOURCE_CALENDAR_ID` to that calendar, on the connection that owns it. Bind every alias in `CALENDARS` in each Zap.
7. **Old automations.** Ask if anything else already copies events between these calendars (a Classic Zap, Reclaim, a calendar app). Have them turn it off when these go live, or every meeting gets two holds.

## Test it

Use a fake event far enough ahead that nothing else is there, at an hour no rule filters out. Run the source calendar's `event_updated` draft with a Google Calendar event like this:

```json
{
  "id": "testhold0001",
  "status": "confirmed",
  "htmlLink": "https://www.google.com/calendar/event?eid=<base64url of 'testhold0001 SOURCE_CALENDAR_ID'>",
  "created": "2026-11-01T10:00:00Z",
  "updated": "2026-11-01T10:05:00Z",
  "summary": "Test meeting",
  "start": { "dateTime": "2026-12-20T03:00:00Z" },
  "end": { "dateTime": "2026-12-20T03:30:00Z" }
}
```

The Zap reads the source calendar from `eid`, so encode `"<event id> <calendar id>"` as base64url (no padding). Then:

1. Check that each target calendar got one hold.
2. Run it again with `start` and `end` half an hour later and a newer `updated`. The holds should move, not multiply.
3. Run the `event_cancelled` draft with the same event and `"status": "cancelled"`. The holds should be gone.

The calendars end up as they started. Publish only after that, and confirm the triggers are on.

## Notes

- The rules have tests: `node --experimental-strip-types tests/mirror.test.ts`.
- Holds created by older tools with the same title at the same time are adopted instead of duplicated.
- Cost: 0 to 2 Zapier tasks per target calendar for each change.
