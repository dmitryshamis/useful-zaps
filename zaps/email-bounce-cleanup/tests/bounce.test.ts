// Run with: node --experimental-strip-types zaps/email-bounce-cleanup/tests/bounce.test.ts
import { bouncedRecipients, classify, looksLikeBounce, parseBounce, smtpStatus } from "../src/lib/bounce.ts";

let failed = 0;
const eq = (actual: unknown, expected: unknown, label: string) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${ok ? "" : ` (got ${JSON.stringify(actual)})`}`);
};

const me = ["example.com"];
const gmailNotFound = `** Address not found **

Your message wasn't delivered to Pat.Lee@acme.com because the address couldn't be found, or is unable to receive mail.

The response was:

550 5.1.1 The email account that you tried to reach does not exist.
Final-Recipient: rfc822; pat.lee@acme.com
Action: failed
Status: 5.1.1`;

const gmailBlocked = `** Message blocked **

Your message to lee@globex.com has been blocked. See technical details below for more information.

The response from the remote server was:
550 permanent failure for one or more recipients (lee@globex.com:blocked)`;

const postfix = `This is the mail system at host mx.example.com.

I'm sorry to have to inform you that your message could not
be delivered to one or more recipients.

<sam@other.com>: host mx.other.com said: 550 5.1.1 <sam@other.com>: Recipient address rejected: User unknown`;

const fullMailbox = `Delivery incomplete
There was a temporary problem delivering your message to kim@acme.com. Gmail will retry for 47 more hours.
The response was: 452 4.2.2 The email account that you tried to reach is over quota.`;

const daemon = "mailer-daemon" + "@googlemail.com";
const subject = "Delivery Status Notification (Failure)";

// --- is it a bounce? ---
eq(looksLikeBounce(daemon, subject), true, "Gmail's delivery notice is a bounce");
eq(looksLikeBounce("pat@acme.com", "Lunch?"), false, "a normal email is not");
eq(parseBounce({ sender: "pat@acme.com", subject: "Lunch?", body: gmailNotFound }, me), null, "normal emails are ignored even if they quote a bounce");

// --- who bounced ---
eq(bouncedRecipients(gmailNotFound, me), ["pat.lee@acme.com"], "Gmail: address found once, lower-cased");
eq(bouncedRecipients(gmailBlocked, me), ["lee@globex.com"], "Gmail blocked: recipient found");
eq(bouncedRecipients(postfix, me), ["sam@other.com"], "Postfix: recipient found, own server ignored");
eq(bouncedRecipients("Final-Recipient: rfc822; me@example.com", me), [], "your own addresses are never returned");

// --- why ---
eq(smtpStatus(gmailNotFound), "5.1.1", "status header is read");
eq(classify(gmailNotFound, "5.1.1"), "hard", "address not found is hard");
eq(classify(gmailBlocked, smtpStatus(gmailBlocked)), "blocked", "blocked by the server is not treated as a dead address");
eq(classify(postfix, smtpStatus(postfix)), "hard", "user unknown is hard");
eq(classify(fullMailbox, smtpStatus(fullMailbox)), "soft", "full mailbox is soft");

// --- whole notice ---
eq(
  parseBounce({ sender: daemon, subject, body: gmailNotFound }, me),
  { kind: "hard", recipients: ["pat.lee@acme.com"], status: "5.1.1", reason: "Address doesn't exist (Address not found) · SMTP 5.1.1" },
  "full parse of a Gmail hard bounce",
);
eq(parseBounce({ sender: daemon, subject: "Delivery Status Notification (Delay)", body: fullMailbox }, me)?.kind, "soft", "delay notices are soft");

if (failed) {
  console.error(`\n${failed} test(s) failed`);
  process.exit(1);
}
