# useful-zaps

Ready-made [Zapier](https://try.zapier.com/thecreativebrand) **Next Gen Zaps** you can add to your own Zapier account. Each one is a complete, tested workflow. Your AI assistant sets it up with you: it asks a few questions, finds the details in your own apps, and builds it.

| Zap | What it does | Apps |
| :-- | :-- | :-- |
| [beehiiv ⇄ HubSpot Newsletter Sync](zaps/beehiiv-hubspot-sync) | Keeps newsletter subscribes and unsubscribes in step between beehiiv and your CRM, without loops | [beehiiv](https://www.beehiiv.com/?via=Dmitry-Shamis), [HubSpot](https://go.try-hubspot.com/en61zQ) |
| [Calendar Hold Mirror](zaps/calendar-hold-mirror) | Blocks time on your other calendars when one fills up, and moves or removes the holds when meetings change | [Google Calendar](https://referworkspace.app.goo.gl/HNrr) |
| [Email Bounce Cleanup](zaps/email-bounce-cleanup) | Reads bounce notices and records dead addresses on the CRM contact, with no AI step | Gmail, HubSpot |
| [Fathom Content Ideas](zaps/fathom-content-ideas) | Turns meeting transcripts into LinkedIn post ideas in Slack, guided by your own content system | [Fathom](https://get.fathom.ai/dmitry), Slack, Google Drive |
| [Fathom Transcript Filing](zaps/fathom-transcript-filing) | Files every transcript into the right company folder in Google Drive, with no duplicate folders | Fathom, Google Drive |

## How these work

Next Gen Zaps are Zapier workflows written as code instead of built step by step. Zapier runs them, records every run and keeps a version history, just like a regular Zap.

Every Zap in this repo has the same layout:

```
zaps/<zap-name>/
  README.md       what it does, what you need, setup
  SKILL.md        how an AI assistant sets it up with you: what to ask, build and test
  zap.json        trigger, app connections and settings at a glance
  src/config.ts   your settings: the only file you edit
  src/workflow.ts the workflow itself
  src/lib/        helpers
  templates/      anything you set up yourself, like docs to copy
  CHANGELOG.md
```

No account details are included. Each Zap's `src/config.ts` has placeholders like `REPLACE_SLACK_CHANNEL_ID`, each with a note on how to find the value. Your AI assistant fills them in with you, so you don't edit them yourself.

## Install with an AI assistant

The easy way, and the one these Zaps are written for.

1. Connect Zapier to Claude, ChatGPT, Cursor or another AI assistant through [Zapier MCP](https://zapier.com/mcp).
2. Paste this, with the Zap's folder name filled in:

   > Set up this Zap for me: `https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/<zap-name>`

3. Answer its questions. Each Zap's `SKILL.md` tells the assistant what to ask, in plain words. It looks up channel, folder and property IDs in your own apps rather than asking you to paste them, offers to create anything that's missing, and checks every answer with you. Then it builds the Zap, runs a test, and turns it on when you say so.

If you use Claude Code, you can also install a Zap's `SKILL.md` as a skill and just ask for the Zap by name.

## Install by hand

1. Fill in `src/config.ts` for the Zap you want. Each `REPLACE_…` value has a comment saying where to find it, and the Zap's `SKILL.md` has the full list.
2. In Zapier, go to **Automations → Next Gen Zaps → + Create** and open the new Zap's code.
3. Add every file from the Zap's `src/` folder, keeping the same names and folders (`workflow.ts`, `config.ts`, `lib/…`).
4. Set the trigger from `zap.json` and connect each app listed under `connections`, using the alias names shown there.
5. Run a test, then publish and turn it on.

Next Gen Zaps are new, so Zapier's screens may change. If a step looks different, the AI route above adapts automatically.

## Costs

Next Gen Zaps use Zapier tasks at the same rates as regular Zaps: each app action or outside call is one task. Each Zap's README lists roughly what one run uses.

## Contributing

New Zaps are welcome. Copy an existing folder, keep every personal detail in `config.ts` as a placeholder, and run the check below before opening a pull request:

```bash
./scripts/check-anonymized.sh
```

It looks for things that shouldn't be shared: Slack and Google IDs, connection IDs, email addresses and anything on your private denylist. To use a denylist, copy `.anonymize-denylist.example` to `.anonymize-denylist` and add your own names, domains and company names, one per line. That file is never committed.

## License

[MIT](LICENSE). Made by Dmitry Shamis. Some app links in this repo are my referral links.
