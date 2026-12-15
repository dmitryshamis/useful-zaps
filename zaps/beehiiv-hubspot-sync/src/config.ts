// ─────────────────────────────────────────────────────────────
//  Your settings. Your AI assistant fills these in with you: see SKILL.md.
//  Each REPLACE_… value is set per person; its comment says how to find it.
//  The other values are defaults you can keep.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Look up with the user's beehiiv connection (list publications) and confirm by name: the
   *  newsletter to sync, an ID starting "pub_". Also the trigger's publicationId. */
  beehiivPublicationId: "REPLACE_BEEHIIV_PUBLICATION_ID",

  /** Ask the user which HubSpot contact property means "gets the newsletter", then look up its
   *  internal name with their HubSpot connection. It must be a single checkbox ("true"/"false");
   *  if they have none, offer to create one. */
  hubspotNewsletterProperty: "REPLACE_HUBSPOT_NEWSLETTER_PROPERTY",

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
