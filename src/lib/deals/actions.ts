"use server";

import { revalidateTag } from "next/cache";

import { prisma } from "@/lib/db";
import { createLead } from "@/lib/leads/queries";
import { checkRateLimit } from "@/lib/rate-limit/check";
import { getClientIp } from "@/lib/rate-limit/ip";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { CURRENT_DEAL, DEAL_AREA, gbp, type DealVariantKey } from "@/lib/deals/current";
import { getDealOffer } from "@/lib/deals/queries";
import { cleanHomeAnswers, describeHome, homeComplete } from "@/lib/deals/home";

export type SaveDealLeadInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  variant: DealVariantKey;
  home: unknown;
  /** details: contact only (home not asked yet) · checkout: home answered, going to pay. */
  stage: "details" | "checkout";
  /** Honeypot — must stay empty. */
  website?: string;
  /** Lead saved earlier this visit (going back and continuing again updates it). */
  leadId?: string;
};

export type SaveDealLeadResult =
  | { ok: true; leadId: string }
  | { ok: false; errors?: Record<string, string>; message?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/**
 * Deal of the Month: saves the visitor as a lead when they finish the Details
 * step (02), then updates it with their home answers when they continue to
 * payment — so drop-offs are still followed up. Staff alert only
 * (the customer gets their order email after paying). Re-submitting in the
 * same visit updates that lead rather than creating a duplicate.
 */
export async function saveDealLead(input: SaveDealLeadInput): Promise<SaveDealLeadResult> {
  // Honeypot — pretend it worked, store nothing.
  if (str(input.website)) return { ok: true, leadId: "" };

  const firstName = str(input.firstName);
  const lastName = str(input.lastName);
  const email = str(input.email).toLowerCase();
  const phone = str(input.phone);
  const errors: Record<string, string> = {};
  if (firstName.length < 1) errors.firstName = "Enter your first name.";
  if (lastName.length < 1) errors.lastName = "Enter your last name.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (phone.replace(/\D/g, "").length < 10) errors.phone = "Enter a valid UK phone number.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const variant = CURRENT_DEAL.variants.find((v) => v.key === input.variant);
  const price = variant && (await getDealOffer())[variant.key];
  if (!variant || !price) return { ok: false, message: "That charger is no longer available. Please pick the other option." };

  const home = cleanHomeAnswers(input.home);
  const toCheckout = input.stage === "checkout";
  if (toCheckout && !homeComplete(home)) return { ok: false, message: "Please answer the questions about your home first." };

  const reasonForEnquiry = `VCHRGD Seven ${variant.name}`;
  const additionalInformation = [
    `Deal: ${CURRENT_DEAL.badge}`,
    `Charger: ${reasonForEnquiry} (SKU ${variant.sku})`,
    `Price: ${gbp(price.total, true)} inc VAT, fully installed`,
    ...(toCheckout
      ? [describeHome(home), "Stage: Sent to checkout (not paid yet)"]
      : ["Stage: Details given (home questions not answered yet)"]),
  ].join("\n");

  // Same visit, same person, still untouched → update instead of duplicating.
  const leadId = str(input.leadId);
  if (leadId) {
    const existing = await prisma.lead.findUnique({ where: { id: leadId }, select: { email: true, status: true, areaOfEnquiry: true } });
    if (existing && existing.status === "New" && existing.areaOfEnquiry === DEAL_AREA && existing.email.toLowerCase() === email) {
      await prisma.lead.update({
        where: { id: leadId },
        data: { firstName, lastName, phone, reasonForEnquiry, additionalInformation },
      });
      revalidateTag(CACHE_TAGS.leads, { expire: 0 });
      return { ok: true, leadId };
    }
  }

  const ip = await getClientIp();
  const allowed = await checkRateLimit(`lead:${ip}`, { limit: 5, windowMs: 10 * 60_000 });
  if (!allowed) return { ok: false, message: "Too many attempts — please try again in a few minutes." };

  const result = await createLead(
    { firstName, lastName, email, phone, areaOfEnquiry: DEAL_AREA, reasonForEnquiry, additionalInformation },
    { notifyCustomer: false },
  );
  if (!result.ok) return { ok: false, errors: result.errors };
  return { ok: true, leadId: result.id };
}
