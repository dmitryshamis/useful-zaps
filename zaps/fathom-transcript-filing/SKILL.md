---
name: fathom-transcript-filing
description: Build a Next Gen Zap on Zapier that saves each new Fathom meeting transcript as a Google Doc in the right company folder (Clients/Company/Transcripts), matching existing folders so it never creates duplicates. Use when someone records client calls in Fathom and wants every transcript filed by company in Google Drive. Walks the user through every setting.
license: MIT
---

# Fathom Transcript Filing

The Zap's code is at https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/fathom-transcript-filing. If this skill was installed on its own, read the files there.

## What it does

1. **Trigger:** Fathom finishes a transcript.
2. Works out which company the meeting was with from the guests' email domains. Meetings with only the user's own team go to `Internal`, or are skipped. Meetings whose guests all use personal email (Gmail, iCloud and so on) are skipped.
3. **Google Drive** looks for that company's folder in the clients folder. Names are compared ignoring case, punctuation, legal suffixes and `.com`. If nothing matches, **AI by Zapier** checks for near-matches like abbreviations, and only then is a new folder created.
4. Saves the transcript as a Google Doc in `<Company>/Transcripts`, named `<Meeting title> - YYYY-MM-DD`, starting with the date, attendees and recording link.

## Ask the user

Set this up *with* the user. Never hand them `config.ts` to fill in.

- Ask one thing at a time, in plain words. Say why a question matters when it isn't obvious.
- Look IDs up yourself with the user's own Zapier connections, then confirm by name ("I found a channel called #content-ideas. Is that the one?"). Never ask them to paste an ID you can find.
- If something doesn't exist yet (a channel, a property, a doc), offer to create it, and only do it once they say yes.
- If an app has more than one connected account, ask which one to use. Never take the default.
- Before building, show a short summary of every answer and get a yes.

| Setting | Where it lives | How to get it |
| :-- | :-- | :-- |
| Fathom account | trigger connection | Ask which Fathom account records their meetings and bind the trigger to it. People often have more than one, and this is the setting most often wrong. |
| `REPLACE_FATHOM_TRIGGER_ON` | `zap.json` trigger | `my_meetings` (only meetings they recorded) or `team_meetings` (everyone on their Fathom team) |
| `REPLACE_CLIENTS_FOLDER_ID` | `src/config.ts` | Ask which Drive folder holds (or should hold) one folder per company. Find it by name with their Google Drive connection and confirm. Offer to create it if it doesn't exist. |
| `sharedDriveId` | `src/config.ts` | Look it up from the folder: its shared drive's ID, or `""` if it's in My Drive. Don't ask the user. |
| `REPLACE_OWN_DOMAIN` | `src/config.ts` | Take the domain of their Fathom account email and confirm. Add any other domains their team uses. |
| `REPLACE_TIME_ZONE` | `src/config.ts` | Their IANA time zone. Read it from their calendar if you can, and confirm. |

Also ask whether internal-only meetings should be filed in an `Internal` folder (the default) or skipped (`internalFolderName: null`). Leave `transcriptsFolderName` as `Transcripts` unless they name the subfolder something else.

## Build it

Build with Zapier MCP. If the Zapier tools aren't available, help the user connect Zapier MCP first ([zapier.com/mcp](https://zapier.com/mcp) has the steps for Claude, ChatGPT, Cursor and others), then carry on.

1. Load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it.
2. **Files.** Zapier keeps a workflow's files flat. Publish `src/workflow.ts` as `workflow.ts`, `src/config.ts` as `config.ts` (with every `REPLACE_…` value filled in) and each `src/lib/<name>.ts` as `lib/<name>.ts`. Leave the imports as they are, and send every file on each update.
3. **Trigger.** Set it from `zap.json`, filling in its `REPLACE_…` values. For `selected_api`, call `search_triggers` with the app, find the row whose `key` matches the trigger's `action`, and use `<app_key>@<app_version>` from it.
4. **Connections.** Bind each alias under `connections` in `zap.json`, and the trigger, to the accounts the user chose.
5. Create the workflow as private. Test it as a draft (below). Publish it and turn it on only once the test passes and the user says to.

## Test it

Run one draft test with a sample meeting, using a made-up company so it creates a new folder:

```json
{
  "meeting": {
    "title": "Test filing call",
    "scheduled_start_time": "2026-11-09T15:00:00Z",
    "invitees": [{ "name": "Sample Guest", "email": "guest@example.com" }]
  },
  "recording": { "url": "https://example.com/recording" },
  "fathom_user": { "name": "Sample Host", "email": "host@REPLACE_OWN_DOMAIN" },
  "transcript": { "plaintext": "Sample Guest: Thanks for making time today.\nSample Host: Of course." }
}
```

Put the user's real domain in `fathom_user.email`. Check that an `Example/Transcripts` folder and a test doc were created, then ask the user to delete both. Publish only after that, and confirm the trigger is on.

## Notes

- The folder-matching rules have tests: `node --experimental-strip-types tests/match.test.ts`.
- Cost: 3 to 6 Zapier tasks per meeting, depending on whether the company folder already exists.
