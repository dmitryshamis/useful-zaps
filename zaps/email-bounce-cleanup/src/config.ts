// ─────────────────────────────────────────────────────────────
//  Your settings. This is the only file you need to edit.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Your own email domains. Addresses on them are never treated as the one that bounced. */
  ownDomains: ["example.com"],

  /** Which kinds of bounce to record in HubSpot.
   *  hard    — the address doesn't exist (recommended)
   *  blocked — the receiving server refused the message; the address itself may be fine
   *  soft    — temporary trouble such as a full mailbox
   *  unknown — a failure the Zap couldn't classify */
  handle: { hard: true, blocked: false, soft: false, unknown: false },

  /** Add a note to the contact's timeline saying which email bounced and why. */
  addNote: true,

  /** Optional: internal name of a single-checkbox contact property to tick on a recorded bounce,
   *  so you can build a list or filter of bad addresses. null to skip. (HubSpot's own bounce
   *  fields are read-only, so this has to be a property you create.) */
  hubspotBouncedProperty: null as string | null,
};

/** Connection alias. Map it to your HubSpot connection when you set up the Zap. */
export const CONNECTIONS = {
  hubspot: "hubspot",
} as const;
