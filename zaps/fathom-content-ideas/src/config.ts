// ─────────────────────────────────────────────────────────────
//  Your settings. Your AI assistant fills these in with you: see SKILL.md.
//  Each REPLACE_… value is set per person; its comment says how to find it.
//  The other values are defaults you can keep.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Ask the user which channel gets the ideas, then look up its ID with their Slack connection.
   *  If it doesn't exist yet, offer to create it. */
  slackChannelId: "REPLACE_SLACK_CHANNEL_ID",

  /** Ask whether the user already has a content system doc; find it by name with their Google
   *  Drive connection. If not, write it with them from templates/content-system-template.md and
   *  create the doc. The ID of that Google Doc. */
  contentSystemDocId: "REPLACE_CONTENT_SYSTEM_DOC_ID",

  /** Ask the user: whose voice the posts are for, as the AI should refer to them (e.g. "Alex Rivera"). */
  hostName: "REPLACE_HOST_NAME",

  /** Ask the user, or read it from their calendar settings: the IANA time zone for the meeting date
   *  in the Slack header. */
  timeZone: "REPLACE_TIME_ZONE",

  /** Display names on the Slack messages. */
  headerBotName: "Fathom Content Ideas",
  headerBotIcon: ":speech_balloon:",
  ideaBotName: "Content Ideas Bot",
  ideaBotIcon: ":bulb:",
} as const;

/** Connection aliases. Map these to your own Slack and Google Drive connections when you set up the Zap. */
export const CONNECTIONS = {
  slack: "slack",
  googleDrive: "google_drive",
} as const;
