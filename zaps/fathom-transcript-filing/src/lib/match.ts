// Pure helpers for deciding which Clients folder a meeting belongs in.

export const PERSONAL_DOMAINS = [
  "gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "hotmail.com",
  "outlook.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com",
  "aol.com", "proton.me", "protonmail.com", "hey.com", "fastmail.com",
];

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "ac", "gov", "edu"]);
const COMPANY_SUFFIXES = /\b(inc|llc|ltd|limited|corp|corporation|co|gmbh|plc)\.?$/;

export function domainOf(email: string | null | undefined): string {
  const at = (email ?? "").lastIndexOf("@");
  return at === -1 ? "" : (email as string).slice(at + 1).trim().toLowerCase();
}

/** "acme.com", "ACME", "Acme Inc." -> "acme" */
export function normalize(raw: string | null | undefined): string {
  let s = (raw ?? "").trim().toLowerCase();
  if (!s) return "";
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(s)) {
    const parts = s.split(".").filter((p) => p && p !== "www");
    parts.pop(); // top-level domain
    if (parts.length > 1 && SECOND_LEVEL.has(parts[parts.length - 1])) parts.pop();
    s = parts[parts.length - 1] ?? s;
  } else {
    s = s.replace(COMPANY_SUFFIXES, "").trim();
  }
  return s.replace(/[^a-z0-9]/g, "");
}

export type Invitee = { name?: string | null; email?: string | null };

export type MeetingKind =
  | { kind: "internal" }
  | { kind: "personal-only" }
  | { kind: "company"; domain: string };

/** Decide whether a meeting is internal, personal-email-only, or with a company (most common outside domain). */
export function classifyMeeting(
  invitees: Invitee[],
  internalDomains: readonly string[],
  hostEmail?: string | null,
): MeetingKind {
  const internal = internalDomains.map((d) => d.trim().toLowerCase());
  const counts = new Map<string, number>();
  let personal = 0;
  for (const inv of invitees) {
    const d = domainOf(inv.email);
    if (!d || internal.includes(d) || d === domainOf(hostEmail)) continue;
    if (PERSONAL_DOMAINS.includes(d)) {
      personal++;
      continue;
    }
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  if (counts.size > 0) {
    const [domain] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    return { kind: "company", domain };
  }
  return personal > 0 ? { kind: "personal-only" } : { kind: "internal" };
}

export type Folder = { id: string; name: string };

/** First folder whose normalized name equals any of the normalized keys. */
export function findFolder(folders: Folder[], keys: (string | null | undefined)[]): Folder | undefined {
  const wanted = new Set(keys.map(normalize).filter(Boolean));
  return folders.find((f) => wanted.has(normalize(f.name)));
}

/** "north-star.com" -> "North Star" — last-resort folder name. */
export function nameFromDomain(domain: string): string {
  const parts = domain.split(".").filter((p) => p && p !== "www");
  parts.pop();
  if (parts.length > 1 && SECOND_LEVEL.has(parts[parts.length - 1])) parts.pop();
  const label = parts[parts.length - 1] ?? domain;
  return label
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

/** Strip characters Drive or humans won't like in a folder/file name. */
export function safeName(s: string): string {
  return s.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 150);
}
