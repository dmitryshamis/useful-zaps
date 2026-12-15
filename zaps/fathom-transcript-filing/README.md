# Fathom Transcript Filing

Files every meeting transcript into the right company folder in [Google Drive](https://referworkspace.app.goo.gl/HNrr), so everything about one business lives in one place.

When [Fathom](https://get.fathom.ai/dmitry) finishes a transcript, the Zap works out which company the meeting was with from the guests' email addresses and saves the transcript as a Google Doc in:

```
<Your clients folder>/<Company>/Transcripts/<Meeting title> - YYYY-MM-DD
```

Each doc starts with the date, attendees and recording link, followed by the full transcript.

## Why I built it

Every client call has context I need later: what they asked for, what we agreed, how they talk about their business. It was all stuck inside Fathom, one recording at a time. This Zap files every transcript as a Google Doc in that client's folder on my shared drive, and creates the folder if the client is new. So everything about a client lives in one place, for me, my team and the AI tools I point at that folder.

## No duplicate folders

Before it creates a company folder, the Zap looks for an existing one:

1. It compares names with case, spacing, punctuation, legal suffixes and endings like `.com` ignored, so `Acme`, `acme`, `Acme Inc.` and `acme.com` all count as the same company.
2. If nothing matches exactly, an AI step checks the existing folders for near-matches such as abbreviations or parent brands.
3. Only if both come up empty does it create a new folder, named after the company.

## Which meetings go where

| Meeting | Where it goes |
| :-- | :-- |
| Guests from one or more companies | The folder of the company with the most guests |
| Only people from your own domains | `Internal/Transcripts` (or skipped; see `internalFolderName`) |
| Guests using only personal email (Gmail, iCloud, etc.) | Skipped |

## What you need

- A [Zapier](https://try.zapier.com/thecreativebrand) plan with Next Gen Zaps
- Fathom and Google Drive connected in Zapier
- A folder in Google Drive for your clients (it can already have company folders in it)

## Setup

Paste this into Claude, ChatGPT or any AI assistant connected to [Zapier MCP](https://zapier.com/mcp):

> Set up this Zap for me: https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/fathom-transcript-filing

It follows [`SKILL.md`](SKILL.md): it asks about your Fathom account, your clients folder and your own email domains, looks up the IDs itself, then builds and tests the Zap in your Zapier account. It turns the Zap on only when you say so. You never edit a file.

## Cost

Each app action or outside call is one Zapier task. A meeting usually uses 3 to 6 tasks, depending on whether the company folder already exists.
