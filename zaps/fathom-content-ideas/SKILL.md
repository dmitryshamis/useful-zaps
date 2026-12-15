---
name: fathom-content-ideas
description: Build a Next Gen Zap on Zapier that reads each new Fathom meeting transcript against the user's own content system Google Doc and posts LinkedIn post ideas to a Slack channel. Use when someone records calls in Fathom and wants post ideas from them without rereading transcripts. Walks the user through every setting, including writing the content system doc with them.
license: MIT
---

# Fathom Content Ideas

The Zap's code is at https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/fathom-content-ideas. If this skill was installed on its own, read the files there.

## What it does

1. **Trigger:** Fathom finishes a transcript.
2. **Google Drive** reads the content system doc. It's read fresh every run, so edits apply to the next meeting.
3. **AI by Zapier** picks out the moments that fit the user's content pillars, strongest first. If nothing is worth posting, the run stops and nothing goes to Slack.
4. **Slack** gets one message per meeting, with one threaded reply per idea: a summary linked to that moment in the recording, the pillar, the quote with its timestamp, context and why it's worth posting.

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
| `REPLACE_SLACK_CHANNEL_ID` | `src/config.ts` | Ask which channel gets the ideas and look it up with their Slack connection. Offer to create one (e.g. `#content-ideas`). If the channel is private, ask them to add the Zapier app to it. |
| `REPLACE_CONTENT_SYSTEM_DOC_ID` | `src/config.ts` | Ask if they already have a content system doc and find it by name with their Google Drive connection. If they don't, write it with them (next section). |
| `REPLACE_HOST_NAME` | `src/config.ts` | Whose voice the posts are for, as the AI should refer to them |
| `REPLACE_TIME_ZONE` | `src/config.ts` | Their IANA time zone. Read it from their calendar if you can, and confirm. |

Leave the Slack bot names and icons as they are unless the user wants them changed.

### Writing the content system with them

The ideas are only as good as this doc, so most of the setup time belongs here. Interview the user through the sections of [`templates/content-system-template.md`](templates/content-system-template.md), one at a time:

1. **Key names:** people and companies that come up, and the other names they go by, so the AI can follow who's who.
2. **Content pillars:** three to five topics they want to be known for, with a line on each.
3. **What to listen for:** the kinds of moments worth flagging (a client's own words about a problem, a strong opinion, a before-and-after, a number).
4. **What not to capture:** anything confidential or off-brand, such as client names, pricing or personal matters.
5. **Pillars expanded:** for each pillar, the angles and example posts they like.

Draft each section from their answers and read it back before moving on. Then create the Google Doc with their Google Drive connection and use its ID. Keep the `SAMPLE TRANSCRIPT` heading at the bottom: the Zap ignores anything under it, so it's a safe place for a test transcript.

## Build it

Build with Zapier MCP. If the Zapier tools aren't available, help the user connect Zapier MCP first ([zapier.com/mcp](https://zapier.com/mcp) has the steps for Claude, ChatGPT, Cursor and others), then carry on.

1. Load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it.
2. **Files.** Zapier keeps a workflow's files flat. Publish `src/workflow.ts` as `workflow.ts`, `src/config.ts` as `config.ts` (with every `REPLACE_…` value filled in) and each `src/lib/<name>.ts` as `lib/<name>.ts`. Leave the imports as they are, and send every file on each update.
3. **Trigger.** Set it from `zap.json`, filling in its `REPLACE_…` values. For `selected_api`, call `search_triggers` with the app, find the row whose `key` matches the trigger's `action`, and use `<app_key>@<app_version>` from it.
4. **Connections.** Bind each alias under `connections` in `zap.json`, and the trigger, to the accounts the user chose.
5. Create the workflow as private. Test it as a draft (below). Publish it and turn it on only once the test passes and the user says to.

## Test it

Run one draft test with a short transcript that touches one of their pillars, for example:

```json
{
  "meeting": {
    "title": "Test call for content ideas",
    "scheduled_start_time": "2026-11-09T15:00:00Z",
    "invitees": [{ "name": "Sample Client", "email": "client@example.com" }]
  },
  "recording": { "url": "https://example.com/recording" },
  "fathom_user": { "name": "Sample Host", "email": "host@example.com" },
  "transcript": {
    "plaintext": "Sample Client: Honestly, the thing that changed everything was killing our weekly status meeting.\nSample Host: What did you replace it with?\nSample Client: A two-line written update. We got four hours a week back."
  }
}
```

Write the sample around one of the user's own pillars so the AI has something to find. Check that the channel got a header message and at least one idea in its thread, then ask the user to delete the test messages. Publish only after that, and confirm the trigger is on.

## Notes

- If the doc can't be read, the run fails with a clear error rather than guessing. That usually means the Google Drive account can't open the doc.
- The doc is read by ID, so the user can rename or move it.
- Cost: about 3 Zapier tasks per meeting, plus 1 per idea posted. Meetings with nothing worth posting cost less.
