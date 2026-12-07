import { NextResponse } from "next/server";
import { after } from "next/server";

import { prisma } from "@/lib/db";
import { deleteSurveyPhoto } from "@/lib/media/queries";
import { findSurveyByToken } from "@/lib/surveys/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Customer removes one of their own survey photos (before submitting). */
export async function DELETE(_request: Request, { params }: { params: Promise<{ token: string; photoId: string }> }) {
  const { token, photoId } = await params;
  const survey = await findSurveyByToken(token);
  if (!survey) return NextResponse.json({ error: "This survey link has expired." }, { status: 404 });
  if (survey.status !== "Draft" && survey.status !== "NeedsPhotos") {
    return NextResponse.json({ error: "This survey has already been submitted." }, { status: 409 });
  }
  const photo = survey.photos.find((p) => p.id === photoId);
  if (!photo) return NextResponse.json({ error: "Photo not found." }, { status: 404 });

  await prisma.surveyPhoto.delete({ where: { id: photo.id } });
  after(() => deleteSurveyPhoto(photo.key).catch(() => {}));
  return NextResponse.json({ ok: true });
}
