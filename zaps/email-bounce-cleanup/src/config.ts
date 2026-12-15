// ─────────────────────────────────────────────────────────────
//  Your settings. Your AI assistant fills these in with you: see SKILL.md.
//  Each REPLACE_… value is set per person; its comment says how to find it.
//  The other values are defaults you can keep.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Take these from the Gmail address the trigger watches and confirm with the user, adding any
   *  other domains they send from: addresses on them are never treated as the one that bounced. */
  ownDomains: ["REPLACE_OWN_DOMAIN"],

  /** Which kinds of bounce to record in HubSpot.
   *  hard    — the address doesn't exist (recommended)
   *  blocked — the receiving server refused the message; the address itself may be fine
   *  soft    — temporary trouble such as a full mailbox
   *  unknown — a failure the Zap couldn't classify */
  handle: { hard: true, blocked: false, soft: false, unknown: false },

  /** Add a note to the contact's timeline saying which email bounced and why. */
  addNote: true,

  /** Optional. Ask the user whether they want a "bad email" checkbox to filter on; if yes, find or
   *  (with their OK) create a single-checkbox contact property with their HubSpot connection and use
   *  its internal name. null to skip. HubSpot's own bounce fields are read-only. */
  hubspotBouncedProperty: null as string | null,
};

/** Connection alias. Map it to your HubSpot connection when you set up the Zap. */
export const CONNECTIONS = {
  hubspot: "hubspot",
} as const;
