// Run with: node --experimental-strip-types zaps/beehiiv-hubspot-sync/tests/sync.test.ts
import { cleanEmail, planSync } from "../src/lib/sync.ts";

let failed = 0;
const eq = (actual: unknown, expected: unknown, label: string) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : ` (got ${JSON.stringify(actual)})`}`);
};

const src = "hubspot";

eq(cleanEmail("  Pat@example.com "), "pat@example.com", "emails are trimmed and lowercased");
eq(cleanEmail("not-an-email"), null, "invalid emails are rejected");
eq(cleanEmail(undefined), null, "missing emails are rejected");

eq(
  planSync({ event_type: "subscription.created", data: { email: "pat@example.com" } }, src),
  { kind: "mark-subscribed-in-hubspot", email: "pat@example.com" },
  "beehiiv new subscription → mark subscribed in HubSpot",
);
eq(
  planSync({ event_type: "subscription.created", data: { email: "pat@example.com", utm_source: "hubspot" } }, src),
  { kind: "skip", reason: "came-from-hubspot", email: "pat@example.com" },
  "subscription that came from HubSpot is not written back",
);
eq(
  planSync({ event_type: "subscription.deleted", data: { email: "pat@example.com" } }, src),
  { kind: "mark-unsubscribed-in-hubspot", email: "pat@example.com" },
  "beehiiv unsubscribe → mark unsubscribed in HubSpot",
);
eq(
  planSync({ event_type: "subscription.upgraded", data: { email: "pat@example.com" } }, src),
  { kind: "skip", reason: "unhandled-beehiiv-event:subscription.upgraded", email: "pat@example.com" },
  "other beehiiv events are skipped",
);
eq(
  planSync({ event_type: "subscription.deleted", data: { email: "" } }, src),
  { kind: "skip", reason: "no-valid-email" },
  "beehiiv event without an email is skipped",
);
eq(
  planSync({ email: "Lee@other.com" }, src),
  { kind: "subscribe-in-beehiiv", email: "lee@other.com" },
  "HubSpot list contact → subscribe in beehiiv",
);
eq(planSync({ email: null }, src), { kind: "skip", reason: "no-valid-email" }, "HubSpot contact without email is skipped");

if (failed) {
  console.error(`\n${failed} test(s) failed`);
  process.exit(1);
}
