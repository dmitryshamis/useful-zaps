# beehiiv ⇄ HubSpot Newsletter Sync

Keeps your newsletter list and your CRM telling the same story, in both directions.

| When this happens | The Zap does this |
| :-- | :-- |
| Someone subscribes in beehiiv | Ticks your newsletter checkbox on their HubSpot contact (creating the contact if needed) |
| Someone unsubscribes in beehiiv | Unticks the checkbox on their HubSpot contact. Optionally also opts them out of all HubSpot email |
| A contact joins your newsletter list in HubSpot | Adds them to beehiiv as a free subscriber |

## No loops, no strangers

- People this Zap adds to beehiiv are stamped with a UTM source (`hubspot` by default). When beehiiv then reports them as a new subscriber, the Zap recognises them and stops, so nothing bounces back and forth.
- An unsubscribe only touches people who are already HubSpot contacts. It never creates a contact just to record that someone left.
- Email addresses are trimmed, lower-cased and checked before anything is written.

## What you need

- A Zapier plan with Next Gen Zaps
- beehiiv and HubSpot connected in Zapier
- A **single checkbox** contact property in HubSpot for "subscribed to the newsletter"
- A HubSpot list of the contacts who should be on the newsletter (for example, everyone with that checkbox ticked, or everyone opted in to a marketing email type)

## Setup

1. **Fill in [`src/config.ts`](src/config.ts):** your beehiiv publication ID and the internal name of your HubSpot checkbox property. Decide whether beehiiv unsubscribes should also opt people out of **all** HubSpot email: HubSpot treats that as permanent, so it's off by default.
2. **Create the Zap three times**, once per trigger in [`zap.json`](zap.json). The code is identical; only the trigger changes. (A Next Gen Zap has one trigger, and the code works out which kind of event it got.)
3. **Test each one** with a sample event, then publish and turn them on. Turn off any older Zaps that did the same job, or each change will be made twice.

The decision logic has tests: `node --experimental-strip-types tests/sync.test.ts`.

## Cost

1 task for a new subscriber in either direction. An unsubscribe uses 2 (find the contact, update it), or 3 with the "all HubSpot email" option on. Skipped events (loops, invalid emails, people not in HubSpot) cost nothing beyond the lookup.
