# beehiiv ⇄ HubSpot Newsletter Sync

Keeps your newsletter list and your CRM telling the same story, in both directions.

| When this happens | The Zap does this |
| :-- | :-- |
| Someone subscribes in beehiiv | Ticks your newsletter checkbox on their [HubSpot](https://go.try-hubspot.com/en61zQ) contact (creating the contact if needed) |
| Someone unsubscribes in beehiiv | Unticks the checkbox on their HubSpot contact. Optionally also opts them out of all HubSpot email |
| A contact joins your newsletter list in HubSpot | Adds them to beehiiv as a free subscriber |

## Why I built it

I used to run my newsletter in HubSpot, but it didn't have the features I needed to grow it. So I went looking for a newsletter platform that did, and that also fit easily into the rest of my tech stack. [beehiiv](https://www.beehiiv.com/?via=Dmitry-Shamis) did the trick (that's my referral link).

The one catch was keeping contacts in step across two tools. I built this Zap so both lists stay in sync all the time.

## No loops, no strangers

- People this Zap adds to beehiiv are stamped with a UTM source (`hubspot` by default). When beehiiv then reports them as a new subscriber, the Zap recognises them and stops, so nothing bounces back and forth.
- An unsubscribe only touches people who are already HubSpot contacts. It never creates a contact just to record that someone left.
- Email addresses are trimmed, lower-cased and checked before anything is written.

## What you need

- A [Zapier](https://try.zapier.com/thecreativebrand) plan with Next Gen Zaps
- beehiiv and HubSpot connected in Zapier
- A **single checkbox** contact property in HubSpot for "subscribed to the newsletter"
- A HubSpot list of the contacts who should be on the newsletter (for example, everyone with that checkbox ticked, or everyone opted in to a marketing email type)

## Setup

Paste this into Claude, ChatGPT or any AI assistant connected to [Zapier MCP](https://zapier.com/mcp):

> Set up this Zap for me: https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/beehiiv-hubspot-sync

It follows [`SKILL.md`](SKILL.md): it asks about your newsletter, the HubSpot checkbox and list, and how unsubscribes should behave, looks up the IDs itself, then builds and tests the Zap in your Zapier account. It turns the Zap on only when you say so. You never edit a file.

The decision logic has tests: `node --experimental-strip-types tests/sync.test.ts`.

## Cost

1 task for a new subscriber in either direction. An unsubscribe uses 2 (find the contact, update it), or 3 with the "all HubSpot email" option on. Skipped events (loops, invalid emails, people not in HubSpot) cost nothing beyond the lookup.
