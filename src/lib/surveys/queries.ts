import "server-only";

import { cache } from "react";

import { prisma } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import type { Survey, SurveyPhoto } from "@/generated/prisma/client";
import { hashSurveyToken, looksLikeSurveyToken } from "@/lib/surveys/token";
import {
  missingPhotoKinds,
  surveyResumePath,
  type CableRun,
  type Parking,
  type PhotoKind,
  type SurveyStatus,
  type SurveyView,
} from "@/lib/surveys/types";

export type SurveyWithPhotos = Survey & { photos: SurveyPhoto[] };

/** The survey behind a resume token, if the token is valid and not expired. */
export async function findSurveyByToken(token: unknown): Promise<SurveyWithPhotos | null> {
  if (!looksLikeSurveyToken(token)) return null;
  const survey = await prisma.survey.findUnique({
    where: { tokenHash: hashSurveyToken(token) },
    include: { photos: { orderBy: { createdAt: "asc" } } },
  });
  if (!survey || survey.tokenExpires < new Date()) return null;
  return survey;
}

/** Photo URL for the customer (token in the query) or staff (no token, session-checked). */
export const surveyPhotoUrl = (photoId: string, token?: string) =>
  `/api/surveys/photos/${photoId}${token ? `?t=${encodeURIComponent(token)}` : ""}`;

/** What the customer's browser gets: answers + photo URLs, never keys or hashes. */
export function toSurveyView(survey: SurveyWithPhotos, token: string): SurveyView {
  return {
    status: survey.status as SurveyStatus,
    firstName: survey.firstName,
    lastName: survey.lastName,
    email: survey.email,
    phone: survey.phone,
    orderRef: survey.orderRef ?? "",
    charger: survey.charger ?? "",
    chargerProductId: survey.chargerProductId ?? "",
    parking: (survey.parking as Parking) ?? "",
    cableRun: (survey.cableRun as CableRun) ?? "",
    noGas: survey.noGas,
    mpan: survey.mpan ?? "",
    postcode: survey.postcode ?? "",
    address: survey.address ?? "",
    addressLine2: survey.addressLine2 ?? "",
    city: survey.city ?? "",
    notes: survey.notes ?? "",
    reviewNote: survey.status === "NeedsPhotos" ? (survey.reviewNote ?? "") : "",
    photos: survey.photos.map((p) => ({
      id: p.id,
      kind: p.kind as PhotoKind,
      flagged: p.flagged,
      url: surveyPhotoUrl(p.id, token),
    })),
  };
}

export const absoluteResumeUrl = (token: string) => `${SITE_URL}${surveyResumePath(token)}`;

/** Server-side completeness check before a survey can be submitted. */
export function surveyGaps(s: SurveyWithPhotos): string[] {
  const gaps: string[] = [];
  if (!s.charger) gaps.push("Choose a charger");
  if (!s.parking) gaps.push("Tell us about your parking");
  if (!s.cableRun) gaps.push("Estimate the cable run");
  if (!s.mpan || !/^\d{13}$/.test(s.mpan)) gaps.push("Add your 13-digit MPAN");
  if (!s.postcode || !s.address) gaps.push("Add the installation address");
  const missing = missingPhotoKinds(s.photos, s.noGas);
  if (missing.length) gaps.push("Add the required photos");
  return gaps;
}

// ─── Admin reads ──────────────────────────────────────────────────────────────

export const getSurveys = cache(async () =>
  prisma.survey.findMany({
    orderBy: [{ submittedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: 500,
    include: { photos: { select: { id: true, kind: true, flagged: true } } },
  }),
);

export const getSurvey = cache(async (id: string) =>
  prisma.survey.findUnique({ where: { id }, include: { photos: { orderBy: { createdAt: "asc" } } } }),
);

export const getSubmittedSurveyCount = cache(async () => prisma.survey.count({ where: { status: "Submitted" } }));

/** The survey linked to an order (by id, else the most recent by the order's email). */
export const getSurveyForOrder = cache(async (orderId: string, email: string) =>
  prisma.survey.findFirst({
    where: { OR: [{ orderId }, { email: { equals: email, mode: "insensitive" } }] },
    orderBy: { updatedAt: "desc" },
    include: { photos: { select: { id: true } } },
  }),
);
