# Fathom Content Ideas

Turns your meetings into LinkedIn post ideas. When Fathom finishes a transcript, an AI step reads it against your own content system (a Google Doc) and posts the best moments to Slack: one message per meeting, one threaded reply per idea.

Each idea includes:

- a one-line summary that links to that exact moment in the recording
- the content pillar it fits
- the verbatim quote, with its timestamp
- context on who said it and when
- a gut reaction: why it's worth posting

## What you need

- A Zapier plan with Next Gen Zaps
- Fathom, Slack and Google Drive connected in Zapier
- A content system doc (see step 1)

## Setup

1. **Write your content system.** Copy [`templates/content-system-template.md`](templates/content-system-template.md) into a new Google Doc and fill it in: your pillars, what to listen for, and what never to capture. This is where the quality comes from, so be specific.
2. **Make a Slack channel** for the ideas (e.g. `#content-ideas`) and invite the Zapier app to it.
3. **Fill in [`src/config.ts`](src/config.ts):** the channel ID, the doc ID, your name and your time zone.
4. **Create the Zap.** Either:
   - ask an AI assistant connected to Zapier to build it from this folder (see the [main README](../../README.md#install-with-an-ai-assistant)), or
   - follow the manual steps in the main README, using the trigger and connections in [`zap.json`](zap.json).
5. **Test it** with a short transcript, then publish and turn it on.

## How it behaves

- Meetings with nothing worth posting are skipped, and nothing goes to Slack.
- There's no cap on ideas per meeting; they come back strongest first.
- If the doc can't be read, the run fails with a clear error instead of guessing, so you'll see it in the Zap's run history.
- The doc is read by ID, so you can rename or move it freely.

## Cost

Each app action or outside call is one Zapier task. A meeting uses about 3 tasks (reading the doc, the AI step and the Slack header) plus 1 per idea posted.
