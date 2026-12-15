// ─────────────────────────────────────────────────────────────
//  Your settings. Your AI assistant fills these in with you: see SKILL.md.
//  Each REPLACE_… value is set per person; its comment says how to find it.
//  The other values are defaults you can keep.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** Ask the user which Google Drive folder holds one subfolder per company, then find it by name with
   *  their Google Drive connection and confirm. That folder's ID. */
  clientsFolderId: "REPLACE_CLIENTS_FOLDER_ID",

  /** Look up from REPLACE_CLIENTS_FOLDER_ID: its driveId if the folder is in a shared drive, or "" if
   *  it's in My Drive. */
  sharedDriveId: "",

  /** Take these from the user's Fathom account email and confirm, adding any other domains their
   *  team uses: meetings with only these people count as internal. */
  internalDomains: ["REPLACE_OWN_DOMAIN"],

  /** Where internal-only meetings go, inside the clients folder. Set to null to skip internal meetings instead. */
  internalFolderName: "Internal" as string | null,

  /** Name of the subfolder created inside each company folder. */
  transcriptsFolderName: "Transcripts",

  /** Ask the user, or read it from their calendar settings: the IANA time zone for the date in each
   *  doc's name. */
  timeZone: "REPLACE_TIME_ZONE",
};

/** Connection alias. Map it to your own Google Drive connection when you set up the Zap. */
export const CONNECTIONS = {
  googleDrive: "google_drive",
} as const;
