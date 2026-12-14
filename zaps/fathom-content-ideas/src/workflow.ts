import { defineDurable } from "@zapier/zapier-durable";
import { createZapierSdk } from "@zapier/zapier-sdk";
import { z } from "zod";
import { CONFIG, CONNECTIONS } from "./config.ts";
import { buildInstructions } from "./lib/prompt.ts";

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
      .object({ name: z.string().nullable().optional() })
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

const IdeaSchema = z
  .object({
    summary: z.unknown(),
    theme: z.unknown(),
    quote: z.unknown(),
    timestamp: z.unknown(),
    context: z.unknown(),
    gutReaction: z.unknown(),
  })
  .loose();

const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
// Keep Slack link syntax intact
const linkText = (v: string) => v.replace(/[<>|]/g, " ").trim();

function readableDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    timeZone: CONFIG.timeZone,
    month: "long",
    day: "2-digit",
    year: "numeric",
  });
}

/** Read the content system Google Doc as text. Everything from a "SAMPLE TRANSCRIPT" heading down is ignored. */
async function readContentSystemDoc(): Promise<string> {
  const errors: string[] = [];
  for (const mimeType of ["text/markdown", "text/plain"]) {
    const response = await sdk.fetch(
      `https://www.googleapis.com/drive/v3/files/${CONFIG.contentSystemDocId}/export?mimeType=${encodeURIComponent(mimeType)}`,
      { connection: CONNECTIONS.googleDrive, method: "GET" },
    );
    if (!response.ok) {
      errors.push(`${mimeType}: ${response.status}`);
      continue;
    }
    let text = await response.text();
    const cut = text.search(/^#*\s*\**\s*SAMPLE TRANSCRIPT/im);
    if (cut > 0) text = text.slice(0, cut);
    text = text.trim();
    if (text.length > 200) return text;
    errors.push(`${mimeType}: doc looks empty`);
  }
  throw new Error(
    `Couldn't read the content system doc (${errors.join("; ")}). ` +
      "Check CONFIG.contentSystemDocId and that your Google Drive connection can open the doc.",
  );
}

export default defineDurable({
  name: "fathom-content-ideas",
  inputSchema: InputSchema,
  run: async (ctx, rawInput) => {
    const input = InputSchema.parse(rawInput);
    const transcript = input.transcript?.plaintext ?? "";
    if (!transcript.trim()) {
      return { skipped: true, reason: "empty-transcript" };
    }

    const title = input.meeting?.title ?? "Untitled meeting";
    const recordingUrl = input.recording?.url ?? input.recording?.share_url ?? "";
    const host = input.fathom_user?.name ?? "";
    const invitees = (input.meeting?.invitees ?? [])
      .map((i) => i.name ?? i.email ?? "")
      .filter(Boolean);
    const attendees = [host, ...invitees].filter(Boolean).join(", ");
    const date = await ctx.step("format-meeting-date", async () =>
      readableDate(input.meeting?.scheduled_start_time),
    );

    const contentSystem = await ctx.step("load-content-system-doc", async () => readContentSystemDoc());

    const extraction = await ctx.step("extract-content-ideas", async () =>
      sdk.runAction({
        appKey: "AICLIAPI",
        actionType: "write",
        actionKey: "get_completion",
        inputs: {
          authentication_id: "0",
          model_id: "premium/auto",
          instructions: buildInstructions(CONFIG.hostName, contentSystem),
          inputFields: {
            meeting_title: title,
            attendees,
            transcript,
          },
          includeWorkflowData: false,
          isOutputArray: true,
          outputFields: [
            { name: "summary", description: "One sentence summary of the post", type: "text", isRequired: true },
            { name: "theme", description: "Content pillar name, exactly as written in the content system", type: "text", isRequired: true },
            { name: "quote", description: "Verbatim trigger quote with its timestamp", type: "text", isRequired: true },
            { name: "timestamp", description: "Quote start time in whole seconds, digits only", type: "text", isRequired: true },
            { name: "context", description: "1-2 sentences: who/what/when", type: "text", isRequired: true },
            { name: "gutReaction", description: "Raw insight or why this resonates", type: "text", isRequired: true },
          ],
        },
      }),
    );

    const first = (extraction as any)?.data?.[0];
    const rawItems: unknown[] = Array.isArray(first?.result?.items) ? first.result.items : [];
    const ideas = rawItems
      .map((i) => IdeaSchema.safeParse(i))
      .filter((r) => r.success)
      .map((r) => r.data);

    if (ideas.length === 0) {
      return { skipped: true, reason: "no-content-ideas", title };
    }

    const header = await ctx.step("post-meeting-header", async () =>
      sdk.runAction({
        appKey: "SlackCLIAPI",
        actionType: "write",
        actionKey: "channel_message",
        connection: CONNECTIONS.slack,
        inputs: {
          channel: CONFIG.slackChannelId,
          text:
            `*Meeting Title:* ${title}\n${date}\n` +
            (recordingUrl ? `<${recordingUrl}|Fathom Recording Link>\n` : "") +
            `Attendees: ${attendees}\n` +
            `${ideas.length} content idea${ideas.length === 1 ? "" : "s"} in thread :point_down:`,
          as_bot: "yes",
          username: CONFIG.headerBotName,
          icon: CONFIG.headerBotIcon,
          unfurl: "no",
          link_names: "yes",
          add_edit_link: "no",
        },
      }),
    );

    const headerItem = (header as any)?.data?.[0] ?? {};
    const threadTs: string = str(headerItem.ts ?? headerItem.message?.ts);
    if (!threadTs) {
      throw new Error("Slack did not return a ts for the meeting header message");
    }

    for (let i = 0; i < ideas.length; i++) {
      const idea = ideas[i];
      const seconds = str(idea.timestamp).replace(/[^0-9]/g, "");
      const summary = linkText(str(idea.summary));
      const heading =
        recordingUrl && seconds
          ? `*${i + 1}. <${recordingUrl}?timestamp=${seconds}|${summary}>*`
          : `*${i + 1}. ${summary}*`;
      const text =
        `${heading}\n` +
        `:fire: ${str(idea.context)}\n` +
        `:dart: Pillar: ${str(idea.theme)}\n` +
        `:speech_balloon: Quote: ${str(idea.quote)}\n` +
        `:round_pushpin: Gut Reaction: ${str(idea.gutReaction)}`;

      await ctx.step(`post-idea-${i + 1}`, async () =>
        sdk.runAction({
          appKey: "SlackCLIAPI",
          actionType: "write",
          actionKey: "channel_message",
          connection: CONNECTIONS.slack,
          inputs: {
            channel: CONFIG.slackChannelId,
            thread_ts: threadTs,
            text,
            as_bot: "yes",
            username: CONFIG.ideaBotName,
            icon: CONFIG.ideaBotIcon,
            unfurl: "no",
            link_names: "yes",
            add_edit_link: "no",
            reply_broadcast: "no",
          },
        }),
      );
    }

    return { title, ideasPosted: ideas.length, threadTs };
  },
});
