// ─────────────────────────────────────────────────────────────
//  Your settings. This is the only file you need to edit.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Your beehiiv publication ID. In beehiiv: Settings → Publication → API, or the "pub_…" part of
   *  your dashboard URL. */
  beehiivPublicationId: "YOUR_BEEHIIV_PUBLICATION_ID",

  /** Internal name of the HubSpot contact property that says "subscribed to the newsletter". Use a
   *  single checkbox property (values "true"/"false"). In HubSpot: Settings → Properties → open the
   *  property → the internal name is shown under its label. */
  hubspotNewsletterProperty: "YOUR_NEWSLETTER_CHECKBOX_PROPERTY",

  /** When someone unsubscribes in beehiiv, also opt them out of ALL HubSpot marketing email.
   *  HubSpot treats this as permanent: they can't be emailed from HubSpot again unless they opt
   *  back in themselves. Leave false to only update the property above. */
  unsubscribeFromAllHubSpotEmail: false,

  /** Send beehiiv's welcome email to people added from HubSpot. */
  sendWelcomeEmail: false,

  /** UTM source stamped on subscribers added from HubSpot, so you can see where they came from in
   *  beehiiv. Their beehiiv "new subscription" event is skipped instead of being written back. */
  hubspotUtmSource: "hubspot",
};

/** Connection aliases. Map them to your own beehiiv and HubSpot connections when you set up the Zap. */
export const CONNECTIONS = {
  beehiiv: "beehiiv",
  hubspot: "hubspot",
} as const;
