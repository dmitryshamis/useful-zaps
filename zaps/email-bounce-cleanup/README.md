# Email Bounce Cleanup

When an email you send bounces, this Zap reads the bounce notice, works out which address failed and why, and records it on the [HubSpot](https://go.try-hubspot.com/en61zQ) contact. Dead addresses stop quietly sitting in your CRM.

No AI step: bounce notices follow a handful of formats (Gmail, Outlook, Postfix and the standard `Final-Recipient` header), so plain pattern matching reads them reliably and for free.

## Why I built it

I send a lot of email from my own inbox: outreach, follow-ups, intros. When one bounced, the notice got buried and the bad address stayed in HubSpot, so I'd email it again. Repeated bounces hurt the deliverability of everything else I send. Now every bounce gets caught, checked for whether the address is really dead, and noted on the contact in HubSpot, so dead addresses stop getting mail.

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

- A [Zapier](https://try.zapier.com/thecreativebrand) plan with Next Gen Zaps
- [Gmail](https://referworkspace.app.goo.gl/HNrr) (the inbox you send from) and HubSpot connected in Zapier

## Setup

Paste this into Claude, ChatGPT or any AI assistant connected to [Zapier MCP](https://zapier.com/mcp):

> Set up this Zap for me: https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/email-bounce-cleanup

It follows [`SKILL.md`](SKILL.md): it asks about which inbox to watch and which bounces to record, looks up the IDs itself, then builds and tests the Zap in your Zapier account. It turns the Zap on only when you say so. You never edit a file.

The parser has tests: `node --experimental-strip-types tests/bounce.test.ts`.

## Cost

Emails that aren't bounces, or bounces of a kind you don't record, cost nothing. A recorded bounce costs 1 task to look up the contact, plus 1 for the note and 1 for the checkbox.
