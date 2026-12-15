---
name: email-bounce-cleanup
description: Build a Next Gen Zap on Zapier that reads bounce notices in Gmail, works out which address failed and why (no AI step), and records hard bounces on the HubSpot contact with a note and optional checkbox. Use when someone emails contacts from Gmail and wants dead addresses flagged in HubSpot. Walks the user through every setting.
license: MIT
---

# Email Bounce Cleanup

The Zap's code is at https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/email-bounce-cleanup. If this skill was installed on its own, read the files there.

## What it does

1. **Trigger:** a new email in Gmail matching a bounce search (from `mailer-daemon` or `postmaster`).
2. Reads the notice with plain pattern matching (Gmail, Outlook, Postfix and the standard `Final-Recipient` header). It finds the failed address and sorts the bounce into one of four kinds: **hard** (the address doesn't exist), **blocked** (refused by the receiving server), **soft** (temporary, like a full mailbox) or **unknown**.
3. For the kinds the user chose to record, it finds the contact in **HubSpot**. It adds a timeline note saying which address bounced and why, and can tick a checkbox. Addresses that aren't HubSpot contacts are left alone.

## Ask the user

Set this up *with* the user. Never hand them `config.ts` to fill in.

- Ask one thing at a time, in plain words. Say why a question matters when it isn't obvious.
- Look IDs up yourself with the user's own Zapier connections, then confirm by name ("I found a channel called #content-ideas. Is that the one?"). Never ask them to paste an ID you can find.
- If something doesn't exist yet (a channel, a property, a doc), offer to create it, and only do it once they say yes.
- If an app has more than one connected account, ask which one to use. Never take the default.
- Before building, show a short summary of every answer and get a yes.

| Setting | Where it lives | How to get it |
| :-- | :-- | :-- |
| Gmail account | trigger connection | Which inbox they send from. Bind the trigger to that Gmail connection. |
| `REPLACE_OWN_DOMAIN` | `src/config.ts` | Take the domain of that Gmail address and confirm. Add any other domains they send from. |
| `handle` | `src/config.ts` | Explain the four kinds, then ask which to record. Recommend hard only: blocked and soft bounces often come from addresses that still work. |
| `hubspotBouncedProperty` | `src/config.ts` | Ask whether they want a "bad email" checkbox to filter or build lists on. If yes, find or (with their OK) create a single-checkbox contact property and use its internal name. If no, leave it `null`. |
| `addNote` | `src/config.ts` | Default `true`. Ask only if they'd rather have the checkbox alone. |

## Build it

Build with Zapier MCP. If the Zapier tools aren't available, help the user connect Zapier MCP first ([zapier.com/mcp](https://zapier.com/mcp) has the steps for Claude, ChatGPT, Cursor and others), then carry on.

1. Load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it.
2. **Files.** Zapier keeps a workflow's files flat. Publish `src/workflow.ts` as `workflow.ts`, `src/config.ts` as `config.ts` (with every `REPLACE_…` value filled in) and each `src/lib/<name>.ts` as `lib/<name>.ts`. Leave the imports as they are, and send every file on each update.
3. **Trigger.** Set it from `zap.json`, filling in its `REPLACE_…` values. For `selected_api`, call `search_triggers` with the app, find the row whose `key` matches the trigger's `action`, and use `<app_key>@<app_version>` from it.
4. **Connections.** Bind each alias under `connections` in `zap.json`, and the trigger, to the accounts the user chose.
5. Create the workflow as private. Test it as a draft (below). Publish it and turn it on only once the test passes and the user says to.

## Test it

Run one draft test with a made-up address, so nothing is written:

```json
{
  "from": "mailer-daemon@example.com",
  "subject": "Delivery Status Notification (Failure)",
  "body_plain": "** Address not found **\n\nYour message wasn't delivered to nobody-test@example.com because the address couldn't be found.\n\nFinal-Recipient: rfc822; nobody-test@example.com\nAction: failed\nStatus: 5.1.1"
}
```

The output should be `kind: "hard"`, with `not-a-hubspot-contact` for that address. That shows the parsing and the HubSpot lookup work. To see a note, ask the user for a test contact of their own, run it with that address, then ask them to delete the note. Publish only after that, and confirm the trigger is on.

## Notes

- The parser has tests: `node --experimental-strip-types tests/bounce.test.ts`.
- Cost: nothing for emails that aren't bounces or are a kind they don't record. Otherwise 1 task for the lookup, plus 1 for the note and 1 for the checkbox.
