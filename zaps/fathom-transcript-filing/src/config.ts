// ─────────────────────────────────────────────────────────────
//  Your settings. This is the only file you need to edit.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  /** The folder that holds one subfolder per company. Open it in Google Drive; the ID is the last part of the URL:
   *  drive.google.com/drive/folders/<THIS PART> */
  clientsFolderId: "YOUR_CLIENTS_FOLDER_ID",

  /** If that folder lives in a shared drive, put the shared drive's ID here (open the shared drive itself and copy the
   *  last part of the URL). Leave it as "" if the folder is in My Drive. */
  sharedDriveId: "",

  /** Your own email domains. Meetings with only these people count as internal. */
  internalDomains: ["yourcompany.com"],

  /** Where internal-only meetings go, inside the clients folder. Set to null to skip internal meetings instead. */
  internalFolderName: "Internal" as string | null,

  /** Name of the subfolder created inside each company folder. */
  transcriptsFolderName: "Transcripts",

  /** Time zone for the date in each doc's name (IANA name, e.g. "America/New_York"). */
  timeZone: "America/New_York",
};

/** Connection alias. Map it to your own Google Drive connection when you set up the Zap. */
export const CONNECTIONS = {
  googleDrive: "google_drive",
} as const;
