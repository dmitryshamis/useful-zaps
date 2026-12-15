# Fathom Content Ideas

Turns your meetings into LinkedIn post ideas. When [Fathom](https://get.fathom.ai/dmitry) finishes a transcript, an AI step reads it against your own content system (a Google Doc) and posts the best moments to Slack: one message per meeting, one threaded reply per idea.

Each idea includes:

- a one-line summary that links to that exact moment in the recording
- the content pillar it fits
- the verbatim quote, with its timestamp
- context on who said it and when
- a gut reaction: why it's worth posting

## Why I built it

For a long time I struggled to come up with content ideas. Then I realized my best social posts came from real conversations with clients, colleagues and prospects. So now, after every call, this Zap reads the transcript against my content system and posts the ideas worth pursuing to Slack, with the quote that sparked each one. It's how I turn a check-in call with a client into six post ideas before I've even closed the Zoom window.

## What you need

- A [Zapier](https://try.zapier.com/thecreativebrand) plan with Next Gen Zaps
- Fathom, Slack and [Google Drive](https://referworkspace.app.goo.gl/HNrr) connected in Zapier
- A content system doc (see step 1)

## Setup

Paste this into Claude, ChatGPT or any AI assistant connected to [Zapier MCP](https://zapier.com/mcp):

> Set up this Zap for me: https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/fathom-content-ideas

It follows [`SKILL.md`](SKILL.md): it asks about your Fathom account, your Slack channel and your content system (it helps you write one if you don't have it), looks up the IDs itself, then builds and tests the Zap in your Zapier account. It turns the Zap on only when you say so. You never edit a file.

## How it behaves

- Meetings with nothing worth posting are skipped, and nothing goes to Slack.
- There's no cap on ideas per meeting; they come back strongest first.
- If the doc can't be read, the run fails with a clear error instead of guessing, so you'll see it in the Zap's run history.
- The doc is read by ID, so you can rename or move it freely.

## Cost

Each app action or outside call is one Zapier task. A meeting uses about 3 tasks (reading the doc, the AI step and the Slack header) plus 1 per idea posted.
