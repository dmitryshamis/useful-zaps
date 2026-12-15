# Calendar Hold Mirror

For anyone who lives across several [Google calendars](https://referworkspace.app.goo.gl/HNrr) (a day job and a side business, two companies, work and family): each meeting on one calendar shows up as a private "busy" hold on the others, so nobody books over it.

Unlike a copy-on-create Zap, the hold **follows the meeting**:

| The meeting is… | The hold is… |
| :-- | :-- |
| Created | Created at the same time on each target calendar |
| Moved | Moved |
| Cancelled, deleted or declined | Removed |
| Marked "Free", all-day, or a working-location block | Not created (each is a setting) |
| Already over | Left alone |

Holds carry only a title you choose ("HOLD: Work", "In a meeting") and the time. No guest list, description or link is copied.

## Why I built it

I have three calendars: my personal one and one for each of my two businesses. Keeping all three clear was really tough. I built this Zap so they stay in sync and the right holds and blocks show up in the right places, especially when a meeting affects my wife and kids.

## Rules, not one-way copies

[`src/config.ts`](src/config.ts) lists your calendars and the rules between them, for example:

```ts
{ from: "work", to: "side",   holdTitle: "HOLD: Work" },
{ from: "side", to: "work",   holdTitle: "HOLD: Side" },
{ from: "side", to: "family", holdTitle: "In a meeting", onlyIfStartsOutside: { from: "09:30", to: "14:30" } },
```

The last rule only blocks the family calendar for early or late meetings. `onlyIfTitleContains` limits a rule to matching event titles.

## No loops, no duplicates

Each hold is tagged with a hidden property naming the meeting it mirrors. Holds are never mirrored again, and the Zap always finds a meeting's existing hold and updates it rather than adding another. Holds made by an older Zap with the same title and time are picked up and taken over, so switching over doesn't double them up.

## What you need

- A [Zapier](https://try.zapier.com/thecreativebrand) plan with Next Gen Zaps
- Google Calendar connected in Zapier for each Google account involved (a connection can write to any calendar its account can edit)

## Setup

Paste this into Claude, ChatGPT or any AI assistant connected to [Zapier MCP](https://zapier.com/mcp):

> Set up this Zap for me: https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/calendar-hold-mirror

It follows [`SKILL.md`](SKILL.md): it asks about which calendars should block time on which, and what the holds are called, looks up the IDs itself, then builds and tests the Zap in your Zapier account. It turns the Zap on only when you say so. You never edit a file.

## Cost

Skipped events (holds, past events, events no rule copies from) cost nothing. A new meeting costs 1 task per target calendar. A change or cancellation costs 1 to 2 per target calendar (find the hold, then move or remove it).
