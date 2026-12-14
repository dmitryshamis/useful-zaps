# Fathom Transcript Filing

Files every meeting transcript into the right company folder in Google Drive, so everything about one business lives in one place.

When Fathom finishes a transcript, the Zap works out which company the meeting was with from the guests' email addresses and saves the transcript as a Google Doc in:

```
<Your clients folder>/<Company>/Transcripts/<Meeting title> - YYYY-MM-DD
```

Each doc starts with the date, attendees and recording link, followed by the full transcript.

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

- A Zapier plan with Next Gen Zaps
- Fathom and Google Drive connected in Zapier
- A folder in Google Drive for your clients (it can already have company folders in it)

## Setup

1. **Fill in [`src/config.ts`](src/config.ts):** your clients folder ID, the shared drive ID if the folder is in a shared drive, your own email domains and your time zone.
2. **Create the Zap.** Either:
   - ask an AI assistant connected to Zapier to build it from this folder (see the [main README](../../README.md#install-with-an-ai-assistant)), or
   - follow the manual steps in the main README, using the trigger and connections in [`zap.json`](zap.json).
3. **Test it** with a sample meeting, delete the test doc, then publish and turn it on.

The folder-matching rules have tests: `node --experimental-strip-types tests/match.test.ts`.

## Cost

Each app action or outside call is one Zapier task. A meeting usually uses 3 to 6 tasks, depending on whether the company folder already exists.
