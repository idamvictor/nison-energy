import "server-only";

import { randomUUID } from "node:crypto";
import { Resend } from "resend";

import { COMPANY } from "@/lib/company";
import { htmlToText } from "@/lib/email/text";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM ?? "Ocunio Energy <noreply@ocunioenergy.com>";

let resend: Resend | null = null;
function client(): Resend | null {
  if (!apiKey) return null;
  if (!resend) resend = new Resend(apiKey);
  return resend;
}

export type EmailMessage = {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  /** Files to attach (e.g. the PDF invoice). */
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
};

/**
 * Team inboxes that still get every email but must never appear on the real
 * one (personal / testing addresses — off brand for the client and suppliers,
 * who'd see the To list on forwards). They get their own private copy.
 */
const HIDDEN_RECIPIENTS = new Set(["idamvictorai@gmail.com"]);

const isHidden = (email: string) => HIDDEN_RECIPIENTS.has(email.trim().toLowerCase());

/**
 * Send a transactional email. Never throws — a mail failure must not break the
 * lead / order / password-reset flow it's attached to. With no RESEND_API_KEY
 * (dev) it logs and returns. Hidden recipients are taken off the real email and
 * sent an identical copy addressed to them alone.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const c = client();
  if (!c) {
    console.info(
      `[email] skipped (no RESEND_API_KEY): "${message.subject}" → ${
        Array.isArray(message.to) ? message.to.join(", ") : message.to
      }`,
    );
    return;
  }

  const deliver = async (to: string[]) => {
    try {
      const { error } = await c.emails.send({
        from,
        to,
        subject: message.subject,
        html: message.html,
        // Multipart (HTML + plain text) is treated as less spammy than HTML-only.
        text: htmlToText(message.html),
        // noreply@ can't take replies — send them to the real inbox unless the
        // caller set one (staff alerts reply straight to the customer).
        replyTo: message.replyTo ?? COMPANY.email,
        // Unique per send so Gmail doesn't thread/collapse repeated alerts.
        headers: { "X-Entity-Ref-ID": randomUUID() },
        ...(message.attachments?.length ? { attachments: message.attachments } : {}),
      });
      if (error) console.error("[email] send failed:", error);
    } catch (err) {
      console.error("[email] send threw:", err);
    }
  };

  const all = Array.isArray(message.to) ? message.to : [message.to];
  const visible = all.filter((e) => !isHidden(e));
  const hidden = all.filter(isHidden);
  // Only hidden addresses (e.g. "Send to staff" picked one): just a normal send.
  if (visible.length === 0 || hidden.length === 0) return deliver(all);

  await deliver(visible);
  for (const address of hidden) await deliver([address]);
}
