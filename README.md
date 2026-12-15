# useful-zaps

Ready-made Zapier **Next Gen Zaps** you can add to your own Zapier account. Each one is a complete, tested workflow. You bring your apps and your settings, and everything else is done.

| Zap | What it does | Apps |
| :-- | :-- | :-- |
| [beehiiv ⇄ HubSpot Newsletter Sync](zaps/beehiiv-hubspot-sync) | Keeps newsletter subscribes and unsubscribes in step between beehiiv and your CRM, without loops | beehiiv, HubSpot |
| [Calendar Hold Mirror](zaps/calendar-hold-mirror) | Blocks time on your other calendars when one fills up, and moves or removes the holds when meetings change | Google Calendar |
| [Email Bounce Cleanup](zaps/email-bounce-cleanup) | Reads bounce notices and records dead addresses on the CRM contact, with no AI step | Gmail, HubSpot |
| [Fathom Content Ideas](zaps/fathom-content-ideas) | Turns meeting transcripts into LinkedIn post ideas in Slack, guided by your own content system | Fathom, Slack, Google Drive |
| [Fathom Transcript Filing](zaps/fathom-transcript-filing) | Files every transcript into the right company folder in Google Drive, with no duplicate folders | Fathom, Google Drive |

## How these work

Next Gen Zaps are Zapier workflows written as code instead of built step by step. Zapier runs them, records every run and keeps a version history, just like a regular Zap.

Every Zap in this repo has the same layout:

```
zaps/<zap-name>/
  README.md       what it does, what you need, setup
  zap.json        trigger, app connections and settings at a glance
  src/config.ts   your settings: the only file you edit
  src/workflow.ts the workflow itself
  src/lib/        helpers
  templates/      anything you set up yourself, like docs to copy
  CHANGELOG.md
```

No account details are included. Each Zap's `src/config.ts` has placeholders like `YOUR_SLACK_CHANNEL_ID` for you to fill in.

## Install with an AI assistant

The easiest way. Connect Zapier to Claude, ChatGPT or another AI assistant through [Zapier MCP](https://zapier.com/mcp), then paste:

> Build the Next Gen Zap in this folder in my Zapier account: `https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/<zap-name>`
> Read its README and zap.json, ask me for every value in src/config.ts, use my existing connections for the apps it lists, test it, and only publish it once the test passes.

It will ask for your settings, set up the trigger and connections, run a test, and turn it on.

## Install by hand

1. Fill in `src/config.ts` for the Zap you want.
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

[MIT](LICENSE). Made by Dmitry Shamis.
