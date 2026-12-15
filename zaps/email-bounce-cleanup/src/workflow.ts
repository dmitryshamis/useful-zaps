import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";
import { CONFIG, CONNECTIONS } from "./config.ts";
import { parseBounce } from "./lib/bounce.ts";

const sdk = createZapierSdk();

// Trigger: Gmail "New Email Matching Search" (see zap.json). Gmail's field names vary a little
// between versions, so the input is read loosely.
const InputSchema = z
  .object({
    subject: z.string().nullable().optional(),
    body_plain: z.string().nullable().optional(),
    body: z.string().nullable().optional(),
    snippet: z.string().nullable().optional(),
    from: z.union([z.string(), z.object({ email: z.string().nullable().optional() }).loose()]).nullable().optional(),
    from__email: z.string().nullable().optional(),
    date: z.string().nullable().optional(),
  })
  .loose();

const HUBSPOT = "https://api.hubapi.com/crm/v3/objects";

async function hubspot(path: string, method: string, body?: unknown) {
  const response = await sdk.fetch(`${HUBSPOT}${path}`, {
    connection: CONNECTIONS.hubspot,
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`HubSpot ${method} ${path} returned ${response.status}: ${await response.text()}`);
  return response.json();
}

export default defineDurable({
  name: "email-bounce-cleanup",
  inputSchema: InputSchema,
  run: async (ctx, rawInput) => {
    const email = InputSchema.parse(rawInput);
    const sender = typeof email.from === "string" ? email.from : (email.from?.email ?? email.from__email ?? "");
    const bounce = parseBounce(
      { sender, subject: email.subject ?? "", body: email.body_plain ?? email.body ?? email.snippet ?? "" },
      CONFIG.ownDomains,
    );

    if (!bounce) return { skipped: true, reason: "not-a-bounce" };
    if (!bounce.recipients.length) return { skipped: true, reason: "no-recipient-found", kind: bounce.kind };
    if (!CONFIG.handle[bounce.kind]) return { skipped: true, reason: `${bounce.kind}-bounces-not-handled`, recipients: bounce.recipients };

    const when = await ctx.step("capture-time", async () => new Date().toISOString());
    const results = [];
    for (const address of bounce.recipients) {
      const found = await ctx.step(`find-contact-${address}`, async () =>
        hubspot("/contacts/search", "POST", {
          filterGroups: [{ filters: [{ propertyName: "email", operator: "EQ", value: address }] }],
          properties: ["email"],
          limit: 1,
        }),
      );
      const contactId = (found as any)?.results?.[0]?.id as string | undefined;
      if (!contactId) {
        results.push({ address, did: "not-a-hubspot-contact" });
        continue;
      }

      const did: string[] = [];
      if (CONFIG.hubspotBouncedProperty) {
        await ctx.step(`mark-contact-${address}`, async () =>
          hubspot(`/contacts/${contactId}`, "PATCH", { properties: { [CONFIG.hubspotBouncedProperty!]: "true" } }),
        );
        did.push("marked");
      }
      if (CONFIG.addNote) {
        await ctx.step(`note-${address}`, async () =>
          hubspot("/notes", "POST", {
            properties: {
              hs_timestamp: when,
              hs_note_body: `<p><strong>Email bounced:</strong> ${address}</p><p>${bounce.reason}${email.subject ? `<br>Notice: ${email.subject}` : ""}</p>`,
            },
            associations: [{ to: { id: contactId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 202 }] }],
          }),
        );
        did.push("noted");
      }
      results.push({ address, contactId, did });
    }

    return { kind: bounce.kind, reason: bounce.reason, results };
  },
});
