// Reads a bounce notice and works out who bounced and why. No app calls here, so it can be tested
// on its own.

export type BounceKind =
  /** The address doesn't exist: stop emailing it. */
  | "hard"
  /** The receiving server refused the message (spam filter, policy). The address may be fine. */
  | "blocked"
  /** Temporary trouble (full mailbox, server down). Usually delivers on retry. */
  | "soft"
  /** A delivery failure we couldn't classify. */
  | "unknown";

export type Bounce = {
  kind: BounceKind;
  recipients: string[];
  /** SMTP status such as 5.1.1, when the notice includes one. */
  status: string | null;
  /** One line explaining the failure, for the CRM note. */
  reason: string;
};

const EMAIL = /[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

const SENDER_HINTS = /mailer-daemon|postmaster|mail delivery (subsystem|system)|microsoftexchange/i;
const SUBJECT_HINTS = /delivery status notification|undeliver|delivery (has )?failed|failure notice|returned mail|could not be delivered|mail delivery failed|not delivered/i;

const HARD_TEXT =
  /address not found|couldn't be found|does not exist|doesn't exist|no such user|user unknown|unknown user|recipient address rejected|invalid recipient|mailbox unavailable|account (has been )?disabled|account is inactive|recipient not found|address rejected/i;
const BLOCKED_TEXT = /has been blocked|message blocked|blocked|spam|policy|rejected for policy|not authorized|blacklist|blocklist/i;
const SOFT_TEXT = /mailbox (is )?full|over quota|quota exceeded|temporar|try again later|will retry|delayed|deferred|delivery incomplete|still trying/i;

export function cleanEmail(value: string): string {
  return value.trim().replace(/^[<("']+|[>)"'.,;:]+$/g, "").toLowerCase();
}

/** True when the email looks like a delivery-failure notice at all. */
export function looksLikeBounce(sender: string, subject: string): boolean {
  return SENDER_HINTS.test(sender) || SUBJECT_HINTS.test(subject);
}

/**
 * The addresses that failed. Structured headers first (Final-Recipient / Original-Recipient), then
 * the wording Gmail, Outlook and common mail servers use. Your own addresses and the bounce
 * system's are never returned.
 */
export function bouncedRecipients(body: string, ignoreDomains: string[]): string[] {
  const found: string[] = [];
  const add = (raw: string) => {
    for (const m of raw.match(EMAIL) ?? []) {
      const e = cleanEmail(m);
      const domain = e.split("@")[1] ?? "";
      if (/^(mailer-daemon|postmaster|noreply|no-reply)@/.test(e)) continue;
      if (ignoreDomains.some((d) => domain === d.toLowerCase() || domain.endsWith(`.${d.toLowerCase()}`))) continue;
      if (!found.includes(e)) found.push(e);
    }
  };

  const patterns = [
    /^(?:Final|Original)-Recipient:\s*rfc822;\s*(\S+)/gim,
    /wasn['’]t delivered to\s+(\S+)/gi,
    /Your message to\s+(\S+)\s+(?:has been|was|couldn['’]t be)/gi,
    /Delivery to the following recipients? failed[^\n]*\n+\s*((?:\S+@\S+\s*)+)/gi,
    /could not be delivered to[^\n]*?(\S+@\S+)/gi,
    /^\s*<(\S+@\S+)>:/gim,
  ];
  for (const p of patterns) for (const m of body.matchAll(p)) add(m[1]);
  return found;
}

export function smtpStatus(body: string): string | null {
  const header = body.match(/^Status:\s*([245]\.\d{1,3}\.\d{1,3})/im);
  if (header) return header[1];
  const inline = body.match(/\b([45]\.\d{1,3}\.\d{1,3})\b/);
  return inline ? inline[1] : null;
}

export function classify(body: string, status: string | null): BounceKind {
  if (status?.startsWith("4.") || (!status && SOFT_TEXT.test(body))) return "soft";
  if (status?.startsWith("5.1.") || HARD_TEXT.test(body)) return "hard";
  if (status?.startsWith("5.7.") || BLOCKED_TEXT.test(body)) return "blocked";
  if (SOFT_TEXT.test(body)) return "soft";
  return "unknown";
}

/** A short, human reason: the notice's own headline if it has one, otherwise the SMTP status. */
export function reasonLine(body: string, kind: BounceKind, status: string | null): string {
  const headline = body.match(/\*\*\s*([^*\n]{3,80}?)\s*\*\*/)?.[1];
  const label = { hard: "Address doesn't exist", blocked: "Blocked by the receiving server", soft: "Temporary delivery problem", unknown: "Delivery failed" }[kind];
  return [headline && headline.toLowerCase() !== label.toLowerCase() ? `${label} (${headline})` : label, status && `SMTP ${status}`]
    .filter(Boolean)
    .join(" · ");
}

export function parseBounce(input: { sender: string; subject: string; body: string }, ignoreDomains: string[]): Bounce | null {
  if (!looksLikeBounce(input.sender, input.subject)) return null;
  const body = input.body.replace(/\r\n/g, "\n");
  const status = smtpStatus(body);
  const kind = classify(body, status);
  return { kind, recipients: bouncedRecipients(body, ignoreDomains), status, reason: reasonLine(body, kind, status) };
}
