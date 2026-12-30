"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { prisma } from "@/lib/db";
import { getCurrentUser, requirePermission } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit/check";
import { getClientIp } from "@/lib/rate-limit/ip";
import { sendEmail } from "@/lib/email/client";
import { getStaffEmails } from "@/lib/email/recipients";
import {
  staffSurveySubmitted,
  surveyApprovedEmail,
  surveyNeedsPhotosEmail,
  surveyReminderEmail,
  surveyStartedEmail,
  surveySubmittedEmail,
} from "@/lib/email/templates";
import { newSurveyToken } from "@/lib/surveys/token";
import { deleteSurveyPhoto } from "@/lib/media/queries";
import { absoluteResumeUrl, findSurveyByToken, surveyGaps, toSurveyView } from "@/lib/surveys/queries";
import {
  CABLE_OPTIONS,
  PARKING_OPTIONS,
  photoRequests,
  type SurveyPatch,
  type SurveyView,
} from "@/lib/surveys/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

type Fail = { ok: false; error: string; errors?: Record<string, string> };

function revalidateAdmin(id?: string) {
  revalidatePath("/admin/surveys");
  if (id) revalidatePath(`/admin/surveys/${id}`);
}

// ─── Customer ─────────────────────────────────────────────────────────────────

export type StartSurveyInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  orderRef?: string;
  /** Honeypot — must stay empty. */
  website?: string;
};

/** Step 01: creates the survey + private resume token, emails the resume link. */
export async function startSurvey(
  input: StartSurveyInput,
): Promise<{ ok: true; token: string; survey: SurveyView } | Fail> {
  if (str(input.website)) return { ok: false, error: "Could not start your survey." };

  const firstName = str(input.firstName, 80);
  const lastName = str(input.lastName, 80);
  const email = str(input.email, 160).toLowerCase();
  const phone = str(input.phone, 40);
  const errors: Record<string, string> = {};
  if (!firstName) errors.firstName = "Enter your first name.";
  if (!lastName) errors.lastName = "Enter your last name.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (phone.replace(/\D/g, "").length < 10) errors.phone = "Enter a valid UK phone number.";
  if (Object.keys(errors).length) return { ok: false, error: "Please check the highlighted fields.", errors };

  const ip = await getClientIp();
  if (!(await checkRateLimit(`survey-start:${ip}`, { limit: 5, windowMs: 10 * 60_000 }))) {
    return { ok: false, error: "Too many attempts — please try again in a few minutes." };
  }

  const user = await getCurrentUser();
  const { token, tokenHash, expires } = newSurveyToken();
  const survey = await prisma.survey.create({
    data: {
      tokenHash,
      tokenExpires: expires,
      firstName,
      lastName,
      email,
      phone,
      orderRef: str(input.orderRef, 40).toUpperCase() || null,
      userId: user?.id ?? null,
    },
    include: { photos: true },
  });
  revalidateAdmin();

  after(async () => {
    await sendEmail({
      to: email,
      ...(await surveyStartedEmail({ id: survey.id, firstName, lastName, email, phone, surveyUrl: absoluteResumeUrl(token) })),
    });
  });

  return { ok: true, token, survey: toSurveyView(survey, token) };
}

/** Auto-save: whitelisted, validated fields only; locked once submitted / approved. */
export async function saveSurvey(token: string, patch: SurveyPatch): Promise<{ ok: true } | Fail> {
  const survey = await findSurveyByToken(token);
  if (!survey) return { ok: false, error: "This survey link has expired. Please start a new survey." };
  if (survey.status !== "Draft" && survey.status !== "NeedsPhotos") return { ok: false, error: "This survey has already been submitted." };
  if (!(await checkRateLimit(`survey-save:${survey.id}`, { limit: 240, windowMs: 10 * 60_000 }))) {
    return { ok: false, error: "Saving too often — please wait a moment." };
  }

  const data: Record<string, string | boolean | null> = {};
  const text = (key: keyof SurveyPatch, max: number, required = false) => {
    if (!(key in patch)) return;
    const v = str(patch[key], max);
    if (required && !v) return;
    data[key] = v || null;
  };
  text("firstName", 80, true);
  text("lastName", 80, true);
  text("phone", 40, true);
  text("orderRef", 40);
  text("charger", 160);
  text("chargerProductId", 200);
  text("postcode", 12);
  text("address", 200);
  text("addressLine2", 200);
  text("city", 100);
  text("notes", 2000);
  if ("parking" in patch) data.parking = PARKING_OPTIONS.some((o) => o.key === patch.parking) ? patch.parking! : null;
  if ("cableRun" in patch) data.cableRun = CABLE_OPTIONS.some((o) => o.key === patch.cableRun) ? patch.cableRun! : null;
  if ("noGas" in patch) data.noGas = patch.noGas === true;
  if ("mpan" in patch) data.mpan = str(patch.mpan, 30).replace(/\D/g, "").slice(0, 13) || null;
  if (typeof data.postcode === "string") data.postcode = data.postcode.toUpperCase();

  if (Object.keys(data).length) await prisma.survey.update({ where: { id: survey.id }, data });
  return { ok: true };
}

/** Re-reads the survey (e.g. after uploads), for the client to refresh state. */
export async function loadSurvey(token: string): Promise<{ ok: true; survey: SurveyView } | Fail> {
  const survey = await findSurveyByToken(token);
  if (!survey) return { ok: false, error: "This survey link has expired. Please start a new survey." };
  return { ok: true, survey: toSurveyView(survey, token) };
}

/** Final step: server-side completeness check, link the order, notify staff + customer. */
export async function submitSurvey(token: string): Promise<{ ok: true } | Fail> {
  const survey = await findSurveyByToken(token);
  if (!survey) return { ok: false, error: "This survey link has expired. Please start a new survey." };
  if (survey.status === "Submitted" || survey.status === "Approved") return { ok: true };

  const gaps = surveyGaps(survey);
  if (gaps.length) return { ok: false, error: `Almost there — ${gaps.join(", ").toLowerCase()}.` };

  // Link the order when the reference and email match.
  let orderId = survey.orderId;
  if (!orderId && survey.orderRef) {
    const order = await prisma.order.findFirst({
      where: { reference: survey.orderRef, email: { equals: survey.email, mode: "insensitive" } },
      select: { id: true },
    });
    orderId = order?.id ?? null;
  }

  // Retakes replace the photos staff flagged.
  const flagged = survey.photos.filter((p) => p.flagged);
  await prisma.$transaction([
    prisma.surveyPhoto.deleteMany({ where: { id: { in: flagged.map((p) => p.id) } } }),
    prisma.survey.update({ where: { id: survey.id }, data: { status: "Submitted", submittedAt: new Date(), orderId, seenAt: null } }),
  ]);
  revalidateAdmin(survey.id);

  const photoCount = survey.photos.length - flagged.length;
  const emailInput = {
    id: survey.id,
    firstName: survey.firstName,
    lastName: survey.lastName,
    email: survey.email,
    phone: survey.phone,
    postcode: survey.postcode,
    charger: survey.charger,
    photoCount,
  };
  after(async () => {
    await Promise.all(flagged.map((p) => deleteSurveyPhoto(p.key).catch(() => {})));
    await sendEmail({ to: await getStaffEmails(), replyTo: survey.email, ...staffSurveySubmitted(emailInput) });
    await sendEmail({ to: survey.email, ...(await surveySubmittedEmail(emailInput)) });
  });
  return { ok: true };
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export async function setSurveyPhotoFlag(photoId: string, flagged: boolean): Promise<{ ok: true } | Fail> {
  await requirePermission("surveys.review");
  const photo = await prisma.surveyPhoto.update({ where: { id: photoId }, data: { flagged }, select: { surveyId: true } });
  revalidateAdmin(photo.surveyId);
  return { ok: true };
}

export async function approveSurvey(id: string): Promise<{ ok: true } | Fail> {
  const user = await requirePermission("surveys.review");
  const survey = await prisma.survey.update({
    where: { id },
    data: { status: "Approved", reviewedAt: new Date(), reviewedById: user.id, reviewNote: null },
  });
  await prisma.surveyPhoto.updateMany({ where: { surveyId: id }, data: { flagged: false } });
  revalidateAdmin(id);
  after(async () => {
    await sendEmail({
      to: survey.email,
      ...(await surveyApprovedEmail({ id, firstName: survey.firstName, lastName: survey.lastName, email: survey.email, phone: survey.phone })),
    });
  });
  return { ok: true };
}

/**
 * Nudge a customer who left their survey unfinished (Draft only). Tokens are
 * stored hashed, so this issues a fresh resume link (the old one stops working)
 * and emails it with what's still missing.
 */
export async function sendSurveyReminder(id: string): Promise<{ ok: true } | Fail> {
  await requirePermission("surveys.review");
  const survey = await prisma.survey.findUnique({ where: { id }, include: { photos: true } });
  if (!survey) return { ok: false, error: "Survey not found." };
  if (survey.status !== "Draft") return { ok: false, error: "Reminders are only for surveys still being filled in." };
  if (!(await checkRateLimit(`survey-remind:${id}`, { limit: 1, windowMs: 10 * 60_000 }))) {
    return { ok: false, error: "A reminder was just sent — wait 10 minutes before sending another." };
  }

  const { token, tokenHash, expires } = newSurveyToken();
  await prisma.survey.update({ where: { id }, data: { tokenHash, tokenExpires: expires } });
  revalidateAdmin(id);

  const missing = surveyGaps(survey);
  after(async () => {
    await sendEmail({
      to: survey.email,
      ...(await surveyReminderEmail({
        id,
        firstName: survey.firstName,
        lastName: survey.lastName,
        email: survey.email,
        phone: survey.phone,
        surveyUrl: absoluteResumeUrl(token),
        missing,
      })),
    });
  });
  return { ok: true };
}

/**
 * Ask for retakes: needs at least one flagged photo. Issues a fresh resume link
 * (the old token is only on the customer's device) and emails it with the note.
 */
export async function requestSurveyPhotos(id: string, note: string): Promise<{ ok: true } | Fail> {
  const user = await requirePermission("surveys.review");
  const survey = await prisma.survey.findUnique({ where: { id }, include: { photos: true } });
  if (!survey) return { ok: false, error: "Survey not found." };
  const flaggedKinds = [...new Set(survey.photos.filter((p) => p.flagged).map((p) => p.kind))];
  if (flaggedKinds.length === 0) return { ok: false, error: "Flag at least one photo to retake first." };

  const { token, tokenHash, expires } = newSurveyToken();
  const cleanNote = str(note, 1000);
  await prisma.survey.update({
    where: { id },
    data: {
      status: "NeedsPhotos",
      reviewNote: cleanNote || null,
      reviewedAt: new Date(),
      reviewedById: user.id,
      tokenHash,
      tokenExpires: expires,
    },
  });
  revalidateAdmin(id);

  const titles = photoRequests(survey.parking as never)
    .filter((r) => flaggedKinds.includes(r.kind))
    .map((r) => r.title);
  after(async () => {
    await sendEmail({
      to: survey.email,
      ...(await surveyNeedsPhotosEmail({
        id,
        firstName: survey.firstName,
        lastName: survey.lastName,
        email: survey.email,
        phone: survey.phone,
        surveyUrl: absoluteResumeUrl(token),
        photos: titles,
        note: cleanNote,
      })),
    });
  });
  return { ok: true };
}
