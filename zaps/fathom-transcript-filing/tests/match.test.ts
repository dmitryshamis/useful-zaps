// Run with: node --experimental-strip-types zaps/fathom-transcript-filing/tests/match.test.ts
import { classifyMeeting, findFolder, nameFromDomain, normalize } from "../src/lib/match.ts";

let failed = 0;
const eq = (actual: unknown, expected: unknown, label: string) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : ` (got ${JSON.stringify(actual)})`}`);
};

const internal = ["example.com"];
const folders = [
  { id: "1", name: "Acme" },
  { id: "2", name: "Globex Corp" },
  { id: "3", name: "Internal" },
];

eq(normalize("acme.com"), "acme", "domain is reduced to its name");
eq(normalize("ACME"), "acme", "case is ignored");
eq(normalize("Acme Inc."), "acme", "legal suffix is ignored");
eq(normalize("www.acme.co.uk"), "acme", "two-part endings like .co.uk");
eq(normalize("mail.acme.io"), "acme", "subdomains are ignored");
eq(findFolder(folders, ["acme.com"])?.id, "1", "acme.com matches the Acme folder");
eq(findFolder(folders, ["globex.com"])?.id, "2", "globex.com matches Globex Corp");
eq(findFolder(folders, ["acmetools.com"])?.id, undefined, "no false match on a longer name");
eq(
  classifyMeeting([{ email: "me@example.com" }, { email: "a@acme.com" }, { email: "b@acme.com" }, { email: "c@other.com" }], internal),
  { kind: "company", domain: "acme.com" },
  "the company with the most guests wins",
);
eq(classifyMeeting([{ email: "me@example.com" }], internal), { kind: "internal" }, "only your own domain = internal");
eq(classifyMeeting([{ email: "me@example.com" }, { email: "x@gmail.com" }], internal), { kind: "personal-only" }, "only personal email = skipped");
eq(classifyMeeting([], internal), { kind: "internal" }, "no guests = internal");
eq(nameFromDomain("north-star.com"), "North Star", "fallback folder name from domain");

if (failed) {
  console.error(`${failed} test(s) failed`);
  process.exit(1);
}
