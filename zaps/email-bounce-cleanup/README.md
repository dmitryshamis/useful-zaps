# Email Bounce Cleanup

When an email you send bounces, this Zap reads the bounce notice, works out which address failed and why, and records it on the HubSpot contact. Dead addresses stop quietly sitting in your CRM.

No AI step: bounce notices follow a handful of formats (Gmail, Outlook, Postfix and the standard `Final-Recipient` header), so plain pattern matching reads them reliably and for free.

## Not every bounce means a dead address

| Kind | Example | Recorded by default |
| :-- | :-- | :-- |
| **Hard** | "Address not found", `550 5.1.1 User unknown` | Yes |
| **Blocked** | "Your message has been blocked" (spam filter or policy) | No: the address may be fine |
| **Soft** | "Mailbox full", "Gmail will retry" | No: it usually delivers later |
| **Unknown** | Anything else | No |

Change which kinds count in [`src/config.ts`](src/config.ts).

## What it records

For each bounced address that's already a HubSpot contact:

- a **note** on the contact's timeline: which address bounced, why, and the notice's subject
- optionally, a tick in a **checkbox property** you choose, so you can build a "bad email" list or filter (HubSpot's own bounce fields are read-only)

Addresses that aren't in HubSpot are left alone. Your own domains are never treated as the failed address.

## What you need

- A Zapier plan with Next Gen Zaps
- Gmail (the inbox you send from) and HubSpot connected in Zapier

## Setup

1. **Fill in [`src/config.ts`](src/config.ts):** your own domains, which bounce kinds to record, and (optionally) your checkbox property.
2. **Create the Zap** with Gmail's "New Email Matching Search" trigger and the search in [`zap.json`](zap.json), and map the `hubspot` connection.
3. **Test it** with a real bounce (email a made-up address at a real domain), check the contact, then publish and turn it on.

The parser has tests: `node --experimental-strip-types tests/bounce.test.ts`.

## Cost

Emails that aren't bounces, or bounces of a kind you don't record, cost nothing. A recorded bounce costs 1 task to look up the contact, plus 1 for the note and 1 for the checkbox.
