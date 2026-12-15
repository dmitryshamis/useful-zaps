---
name: beehiiv-hubspot-sync
description: Build Next Gen Zaps on Zapier that keep a HubSpot newsletter checkbox in step with beehiiv subscribes and unsubscribes, and add people who join a HubSpot list to beehiiv, without sync loops. Use when someone runs a newsletter on beehiiv and keeps contacts in HubSpot. Walks the user through every setting.
license: MIT
---

# beehiiv ⇄ HubSpot Newsletter Sync

The Zap's code is at https://github.com/dmitryshamis/useful-zaps/tree/main/zaps/beehiiv-hubspot-sync. If this skill was installed on its own, read the files there.

## What it does

The same code is deployed once per trigger, up to three Zaps:

| Trigger | What happens |
| :-- | :-- |
| beehiiv: new subscription | Ticks the newsletter checkbox on the HubSpot contact, creating the contact if needed |
| beehiiv: unsubscribe | Unticks it on an existing contact; optionally also opts them out of all HubSpot email |
| HubSpot: contact added to a list | Adds them to beehiiv as a free subscriber |

Subscribers added from HubSpot are stamped with a UTM source, so their beehiiv "new subscription" event is skipped instead of being written straight back. Unsubscribes never create HubSpot contacts.

## Ask the user

Set this up *with* the user. Never hand them `config.ts` to fill in.

- Ask one thing at a time, in plain words. Say why a question matters when it isn't obvious.
- Look IDs up yourself with the user's own Zapier connections, then confirm by name ("I found a channel called #content-ideas. Is that the one?"). Never ask them to paste an ID you can find.
- If something doesn't exist yet (a channel, a property, a doc), offer to create it, and only do it once they say yes.
- If an app has more than one connected account, ask which one to use. Never take the default.
- Before building, show a short summary of every answer and get a yes.

| Setting | Where it lives | How to get it |
| :-- | :-- | :-- |
| `REPLACE_BEEHIIV_PUBLICATION_ID` | `src/config.ts` and both beehiiv triggers | List publications with their beehiiv connection and confirm the newsletter by name |
| `REPLACE_HUBSPOT_NEWSLETTER_PROPERTY` | `src/config.ts` | Ask which contact property means "gets the newsletter" and look up its internal name with their HubSpot connection. It must be a single checkbox. If they have none, offer to create one. |
| `REPLACE_HUBSPOT_LIST_ID` | HubSpot trigger | Ask whether people should ever be added to beehiiv from HubSpot. If yes, ask which list means "add to the newsletter" and look up its ID. If no, skip the third Zap. |
| `unsubscribeFromAllHubSpotEmail` | `src/config.ts` | Explain the trade-off before asking: HubSpot treats this as permanent, so the person can't get any HubSpot marketing email again unless they opt back in themselves. Default `false`. |
| `sendWelcomeEmail` | `src/config.ts` | Should people added from HubSpot get beehiiv's welcome email? Default `false`. |

Check their Zapier connections for beehiiv and HubSpot first. People with several clients often have several of each, so confirm which account is theirs.

## Build it

Build with Zapier MCP. If the Zapier tools aren't available, help the user connect Zapier MCP first ([zapier.com/mcp](https://zapier.com/mcp) has the steps for Claude, ChatGPT, Cursor and others), then carry on.

1. Load Zapier's build guide with `get_zapier_skill("zapier:build-workflows")` and follow it.
2. **Files.** Zapier keeps a workflow's files flat. Publish `src/workflow.ts` as `workflow.ts`, `src/config.ts` as `config.ts` (with every `REPLACE_…` value filled in) and each `src/lib/<name>.ts` as `lib/<name>.ts`. Leave the imports as they are, and send every file on each update.
3. **Trigger.** Set it from `zap.json`, filling in its `REPLACE_…` values. For `selected_api`, call `search_triggers` with the app, find the row whose `key` matches the trigger's `action`, and use `<app_key>@<app_version>` from it.
4. **Connections.** Bind each alias under `connections` in `zap.json`, and the trigger, to the accounts the user chose.
5. Create the workflow as private. Test it as a draft (below). Publish it and turn it on only once the test passes and the user says to.
6. **One Zap per trigger.** Build each Zap from the same files, with its own trigger: beehiiv `SubscriptionCreated`, beehiiv `SubscriptionDeleted` and, if they want it, HubSpot `new_contact_in_list_resthook_v3`.
7. **Old automations.** Ask if anything else already syncs beehiiv and HubSpot (a Classic Zap, a native integration). Have them turn it off when these go live, or the two will fight.

## Test it

Use one email address the user owns and is happy to subscribe, never a real reader's. Run each draft once:

- **Subscribes:** `{"event_type": "subscription.created", "data": {"email": "<their test address>", "utm_source": "website"}}`. Check that the HubSpot contact's checkbox is ticked.
- **Unsubscribes:** `{"event_type": "subscription.deleted", "data": {"email": "<their test address>"}}`. Check that it's unticked. If `unsubscribeFromAllHubSpotEmail` is on, test with an address they don't mind opting out for good.
- **HubSpot list:** `{"email": "<their test address>"}`. Check that it appears in beehiiv, then ask them to remove it.

Publish each Zap only after its test passes, and confirm the triggers are on.

## Notes

- The sync rules have tests: `node --experimental-strip-types tests/sync.test.ts`.
- Cost: 1 to 3 Zapier tasks per event. Skipped events cost nothing.
