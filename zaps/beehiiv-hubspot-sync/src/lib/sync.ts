// Decides what one incoming event should do. No app calls here, so it can be tested on its own.

export type SyncPlan =
  | { kind: "mark-subscribed-in-hubspot"; email: string }
  | { kind: "mark-unsubscribed-in-hubspot"; email: string }
  | { kind: "subscribe-in-beehiiv"; email: string }
  | { kind: "skip"; reason: string; email?: string };

export type SyncEvent = {
  /** beehiiv events carry the subscriber under `data` and say what happened in `event_type`. */
  event_type?: string | null;
  data?: { email?: string | null; utm_source?: string | null } | null;
  /** HubSpot "New Contact in List" events are the contact itself. */
  email?: string | null;
};

export function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/**
 * @param hubspotUtmSource the UTM source this Zap stamps on subscribers it adds to beehiiv. A beehiiv
 *   "new subscription" carrying it came from HubSpot in the first place, so it is skipped instead of
 *   being written straight back.
 */
export function planSync(event: SyncEvent, hubspotUtmSource: string): SyncPlan {
  if (event.event_type) {
    const email = cleanEmail(event.data?.email);
    if (!email) return { kind: "skip", reason: "no-valid-email" };

    if (event.event_type === "subscription.created" || event.event_type === "subscription.confirmed") {
      if (hubspotUtmSource && event.data?.utm_source === hubspotUtmSource) {
        return { kind: "skip", reason: "came-from-hubspot", email };
      }
      return { kind: "mark-subscribed-in-hubspot", email };
    }
    if (event.event_type === "subscription.deleted") {
      return { kind: "mark-unsubscribed-in-hubspot", email };
    }
    return { kind: "skip", reason: `unhandled-beehiiv-event:${event.event_type}`, email };
  }

  const email = cleanEmail(event.email);
  if (!email) return { kind: "skip", reason: "no-valid-email" };
  return { kind: "subscribe-in-beehiiv", email };
}
