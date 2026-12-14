import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";
import { CONFIG, CONNECTIONS } from "./config.ts";
import {
  classifyMeeting,
  findFolder,
  nameFromDomain,
  normalize,
  safeName,
  type Folder,
} from "./lib/match.ts";

const sdk = createZapierSdk();

const InputSchema = z
  .object({
    recording: z
      .object({
        url: z.string().nullable().optional(),
        share_url: z.string().nullable().optional(),
      })
      .loose()
      .nullable()
      .optional(),
    meeting: z
      .object({
        title: z.string().nullable().optional(),
        scheduled_start_time: z.string().nullable().optional(),
        invitees: z
          .array(
            z
              .object({
                name: z.string().nullable().optional(),
                email: z.string().nullable().optional(),
              })
              .loose(),
          )
          .nullable()
          .optional(),
      })
      .loose()
      .nullable()
      .optional(),
    fathom_user: z
      .object({
        name: z.string().nullable().optional(),
        email: z.string().nullable().optional(),
      })
      .loose()
      .nullable()
      .optional(),
    transcript: z
      .object({ plaintext: z.string().nullable().optional() })
      .loose()
      .nullable()
      .optional(),
  })
  .loose();

/** Drive inputs shared by the create-folder and create-file actions (empty for My Drive). */
const driveInput = CONFIG.sharedDriveId ? { drive: CONFIG.sharedDriveId } : {};

async function listChildFolders(parentId: string): Promise<Folder[]> {
  const params = new URLSearchParams({
    q: `'${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    includeItemsFromAllDrives: "true",
    supportsAllDrives: "true",
    fields: "files(id,name)",
    pageSize: "1000",
  });
  if (CONFIG.sharedDriveId) {
    params.set("driveId", CONFIG.sharedDriveId);
    params.set("corpora", "drive");
  }
  const response = await sdk.fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
    connection: CONNECTIONS.googleDrive,
    method: "GET",
  });
  if (!response.ok) {
    throw new Error(`Google Drive folder listing returned ${response.status}: ${await response.text()}`);
  }
  const body = (await response.json()) as { files?: { id?: string; name?: string }[] };
  return (body.files ?? [])
    .filter((f) => f.id && f.name)
    .map((f) => ({ id: f.id as string, name: f.name as string }));
}

export default defineDurable({
  name: "fathom-transcript-filing",
  inputSchema: InputSchema,
  run: async (ctx, rawInput) => {
    const input = InputSchema.parse(rawInput);
    const transcript = input.transcript?.plaintext ?? "";
    if (!transcript.trim()) {
      return { skipped: true, reason: "empty-transcript" };
    }

    const title = input.meeting?.title ?? "Untitled meeting";
    const invitees = input.meeting?.invitees ?? [];
    const recordingUrl = input.recording?.url ?? input.recording?.share_url ?? "";
    const host = input.fathom_user?.name ?? "";
    const attendees = [host, ...invitees.map((i) => i.name ?? i.email ?? "")]
      .filter(Boolean)
      .join(", ");

    const meeting = classifyMeeting(invitees, CONFIG.internalDomains, input.fathom_user?.email);
    if (meeting.kind === "personal-only") {
      return { skipped: true, reason: "personal-email-guests-only", title };
    }
    if (meeting.kind === "internal" && !CONFIG.internalFolderName) {
      return { skipped: true, reason: "internal-meeting", title };
    }

    const clientFolders = await ctx.step("list-client-folders", async () =>
      listChildFolders(CONFIG.clientsFolderId),
    );

    // ---- Pick (or name) the company folder, avoiding duplicates ----
    let businessFolder: Folder | undefined;
    let newFolderName = CONFIG.internalFolderName ?? "Internal";

    if (meeting.kind === "internal") {
      businessFolder = findFolder(clientFolders, [newFolderName]);
    } else {
      businessFolder = findFolder(clientFolders, [meeting.domain]);

      if (!businessFolder) {
        const guests = invitees
          .filter((i) => (i.email ?? "").toLowerCase().endsWith(`@${meeting.domain}`))
          .map((i) => `${i.name ?? ""} <${i.email ?? ""}>`)
          .join(", ");

        const identified = await ctx.step("identify-company", async () =>
          sdk.runAction({
            appKey: "AICLIAPI",
            actionType: "write",
            actionKey: "get_completion",
            inputs: {
              authentication_id: "0",
              model_id: "premium/auto",
              instructions:
                "You file meeting transcripts into one folder per company. Given the guests' email domain, " +
                "the guests, the meeting title and the list of existing company folders, decide: " +
                "(1) existingFolder: the existing folder that belongs to this same company, even if it is " +
                "spelled differently, abbreviated, or named after a product or parent brand of the company; " +
                "choose NONE unless you are confident it is the same organization. " +
                "(2) companyName: the company's proper display name as it would appear on its website " +
                "(e.g. 'GitHub' for github.com), with no legal suffix like Inc or LLC.",
              inputFields: {
                guest_domain: meeting.domain,
                guests,
                meeting_title: title,
                existing_folders: clientFolders.map((f) => f.name).join("\n"),
              },
              includeWorkflowData: false,
              isOutputArray: false,
              outputFields: [
                {
                  name: "existingFolder",
                  description: "Exact name of the matching existing folder, or NONE",
                  type: "category_single",
                  options: [...clientFolders.map((f) => f.name), "NONE"],
                  isRequired: true,
                },
                {
                  name: "companyName",
                  description: "Company display name",
                  type: "text",
                  isRequired: true,
                },
              ],
            },
          }),
        );

        const item = (identified as any)?.data?.[0] ?? {};
        const fields = item.result?.items?.[0] ?? item.result ?? item;
        const existingName = typeof fields?.existingFolder === "string" ? fields.existingFolder : "";
        const companyName = typeof fields?.companyName === "string" ? fields.companyName.trim() : "";

        // Only trust the AI's pick if it is really one of the folders; then re-check the proper name.
        businessFolder =
          clientFolders.find((f) => f.name === existingName) ??
          findFolder(clientFolders, [companyName]);
        newFolderName = safeName(companyName) || nameFromDomain(meeting.domain);
        if (!normalize(newFolderName)) newFolderName = nameFromDomain(meeting.domain);
      }
    }

    if (!businessFolder) {
      const created = await ctx.step("create-company-folder", async () =>
        sdk.runAction({
          appKey: "GoogleDriveCLIAPI",
          actionType: "write",
          actionKey: "folder",
          connection: CONNECTIONS.googleDrive,
          inputs: { ...driveInput, folder: CONFIG.clientsFolderId, title: newFolderName },
        }),
      );
      const id = (created as any)?.data?.[0]?.id;
      if (!id) throw new Error(`Google Drive did not return an id for new folder "${newFolderName}"`);
      businessFolder = { id: String(id), name: newFolderName };
    }

    // ---- Transcripts subfolder ----
    const subfolders = await ctx.step("list-company-subfolders", async () =>
      listChildFolders(businessFolder!.id),
    );
    let transcriptsFolder = findFolder(subfolders, [CONFIG.transcriptsFolderName]);
    if (!transcriptsFolder) {
      const created = await ctx.step("create-transcripts-folder", async () =>
        sdk.runAction({
          appKey: "GoogleDriveCLIAPI",
          actionType: "write",
          actionKey: "folder",
          connection: CONNECTIONS.googleDrive,
          inputs: { ...driveInput, folder: businessFolder!.id, title: CONFIG.transcriptsFolderName },
        }),
      );
      const id = (created as any)?.data?.[0]?.id;
      if (!id) throw new Error("Google Drive did not return an id for the transcripts folder");
      transcriptsFolder = { id: String(id), name: CONFIG.transcriptsFolderName };
    }

    // ---- Transcript doc ----
    const dates = await ctx.step("format-meeting-date", async () => {
      const iso = input.meeting?.scheduled_start_time;
      const d = iso ? new Date(iso) : new Date();
      const valid = !Number.isNaN(d.getTime());
      const opts = { timeZone: CONFIG.timeZone };
      return {
        short: valid ? d.toLocaleDateString("en-CA", opts) : String(iso),
        long: valid
          ? d.toLocaleDateString("en-US", { ...opts, month: "long", day: "numeric", year: "numeric" })
          : String(iso),
      };
    });

    const docTitle = safeName(`${title} - ${dates.short}`);
    const docBody =
      `${title}\n${dates.long}\n` +
      (attendees ? `Attendees: ${attendees}\n` : "") +
      (recordingUrl ? `Recording: ${recordingUrl}\n` : "") +
      `\n${transcript}`;

    const doc = await ctx.step("create-transcript-doc", async () =>
      sdk.runAction({
        appKey: "GoogleDriveCLIAPI",
        actionType: "write",
        actionKey: "newtxtfile",
        connection: CONNECTIONS.googleDrive,
        inputs: {
          ...driveInput,
          folder: transcriptsFolder!.id,
          title: docTitle,
          file: docBody,
          convert: true,
        },
      }),
    );

    const docItem = (doc as any)?.data?.[0] ?? {};
    return {
      title,
      folder: `${businessFolder.name}/${CONFIG.transcriptsFolderName}`,
      docTitle,
      docId: docItem.id ?? null,
      docLink: docItem.alternateLink ?? docItem.webViewLink ?? null,
    };
  },
});
