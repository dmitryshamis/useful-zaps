import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";
import { CONFIG, CONNECTIONS } from "./config.ts";
import { planSync } from "./lib/sync.ts";

const sdk = createZapierSdk();

// One workflow, three triggers: deploy it once per trigger (see zap.json). beehiiv events arrive as
// { event_type, data: { email, … } }; a HubSpot "New Contact in List" event is the contact itself.
const InputSchema = z
  .object({
    event_type: z.string().nullable().optional(),
    data: z
      .object({
        email: z.string().nullable().optional(),
        status: z.string().nullable().optional(),
        utm_source: z.string().nullable().optional(),
      })
      .loose()
      .nullable()
      .optional(),
    email: z.string().nullable().optional(),
  })
  .loose();

export default defineDurable({
  name: "beehiiv-hubspot-sync",
  inputSchema: InputSchema,
  run: async (ctx, rawInput) => {
    const input = InputSchema.parse(rawInput);
    const plan = planSync(input, CONFIG.hubspotUtmSource);

    if (plan.kind === "skip") {
      return { skipped: true, reason: plan.reason, email: plan.email ?? null };
    }

    if (plan.kind === "mark-subscribed-in-hubspot") {
      await ctx.step("mark-subscribed-in-hubspot", async () =>
        sdk.runAction({
          appKey: "HubSpotCLIAPI",
          actionType: "write",
          actionKey: "upsert_contact",
          connection: CONNECTIONS.hubspot,
          inputs: { email: plan.email, [CONFIG.hubspotNewsletterProperty]: "true" },
        }),
      );
      return { email: plan.email, did: ["hubspot-marked-subscribed"] };
    }

    if (plan.kind === "mark-unsubscribed-in-hubspot") {
      // Only touch people who are already HubSpot contacts: no point creating a contact for a
      // stranger just to record that they left.
      const found = await ctx.step("find-hubspot-contact", async () =>
        sdk.runAction({
          appKey: "HubSpotCLIAPI",
          actionType: "search",
          actionKey: "contactSearch",
          connection: CONNECTIONS.hubspot,
          inputs: { first_search_property_name: "email", first_search_property_value: plan.email },
        }),
      );
      const contactId = (found as any)?.data?.[0]?.id;
      if (!contactId) {
        return { skipped: true, reason: "not-a-hubspot-contact", email: plan.email };
      }

      const did = ["hubspot-marked-unsubscribed"];
      await ctx.step("mark-unsubscribed-in-hubspot", async () =>
        sdk.runAction({
          appKey: "HubSpotCLIAPI",
          actionType: "write",
          actionKey: "update_crm_contact",
          connection: CONNECTIONS.hubspot,
          inputs: { id: String(contactId), [CONFIG.hubspotNewsletterProperty]: "false" },
        }),
      );
      if (CONFIG.unsubscribeFromAllHubSpotEmail) {
        await ctx.step("unsubscribe-from-all-hubspot-email", async () =>
          sdk.runAction({
            appKey: "HubSpotCLIAPI",
            actionType: "write",
            actionKey: "update_email_subscription",
            connection: CONNECTIONS.hubspot,
            inputs: { email: plan.email },
          }),
        );
        did.push("hubspot-unsubscribed-from-all-email");
      }
      return { email: plan.email, did };
    }

    // subscribe-in-beehiiv: they opted in on the HubSpot side, so an earlier beehiiv unsubscribe is
    // knowingly reversed (reactivate_existing).
    await ctx.step("subscribe-in-beehiiv", async () =>
      sdk.runAction({
        appKey: "BeehiivCLIAPI",
        actionType: "write",
        actionKey: "createSubscriber",
        connection: CONNECTIONS.beehiiv,
        inputs: {
          publicationId: CONFIG.beehiivPublicationId,
          email: plan.email,
          tier: "free",
          reactivate_existing: true,
          send_welcome_email: CONFIG.sendWelcomeEmail,
          utm_source: CONFIG.hubspotUtmSource,
        },
      }),
    );
    return { email: plan.email, did: ["beehiiv-subscribed"] };
  },
});
