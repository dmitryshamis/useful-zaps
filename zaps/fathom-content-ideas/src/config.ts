// ─────────────────────────────────────────────────────────────
//  Your settings. This is the only file you need to edit.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Slack channel that gets the ideas. Find the ID in Slack: open the channel → channel name → About → bottom of the panel. */
  slackChannelId: "YOUR_SLACK_CHANNEL_ID",

  /** Your content system Google Doc (made from templates/content-system-template.md).
   *  The ID is the long part of the doc's URL: docs.google.com/document/d/<THIS PART>/edit */
  contentSystemDocId: "YOUR_GOOGLE_DOC_ID",

  /** Whose voice the posts are for, as it should appear to the AI (e.g. "Alex Rivera"). */
  hostName: "YOUR_NAME",

  /** Time zone for the meeting date in the Slack header (IANA name, e.g. "America/New_York"). */
  timeZone: "America/New_York",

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
