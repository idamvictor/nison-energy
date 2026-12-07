import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getSurveyPhotoStream } from "@/lib/media/queries";
import { hashSurveyToken, looksLikeSurveyToken } from "@/lib/surveys/token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Private survey photo. Allowed for the customer holding the survey's resume
 * token (?t=…), or staff who can review surveys. Never cached publicly.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await prisma.surveyPhoto.findUnique({
    where: { id },
    select: { key: true, survey: { select: { tokenHash: true, tokenExpires: true } } },
  });
  if (!photo) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const t = new URL(request.url).searchParams.get("t");
  const tokenOk =
    looksLikeSurveyToken(t) && hashSurveyToken(t) === photo.survey.tokenHash && photo.survey.tokenExpires > new Date();
  if (!tokenOk) {
    const user = await getCurrentUser();
    if (!can(user?.role, "surveys.review")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const object = await getSurveyPhotoStream(photo.key);
  if (!object) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": object.contentType,
      ...(object.contentLength != null ? { "Content-Length": String(object.contentLength) } : {}),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
