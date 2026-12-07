import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { uploadSurveyPhoto } from "@/lib/media/queries";
import { checkRateLimit } from "@/lib/rate-limit/check";
import { getClientIp } from "@/lib/rate-limit/ip";
import { findSurveyByToken, surveyPhotoUrl } from "@/lib/surveys/queries";
import { MAX_PHOTOS_PER_KIND, MAX_PHOTOS_PER_SURVEY, PHOTO_KINDS, type PhotoKind } from "@/lib/surveys/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const toInt = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n < 20000 ? Math.round(n) : null;
};

/**
 * Customer uploads one survey photo (already compressed in the browser).
 * Auth is the private resume token in the URL; files are stored privately.
 */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const survey = await findSurveyByToken(token);
  if (!survey) return NextResponse.json({ error: "This survey link has expired." }, { status: 404 });
  if (survey.status !== "Draft" && survey.status !== "NeedsPhotos") {
    return NextResponse.json({ error: "This survey has already been submitted." }, { status: 409 });
  }

  const ip = await getClientIp();
  if (!(await checkRateLimit(`survey-upload:${ip}`, { limit: 120, windowMs: 10 * 60_000 }))) {
    return NextResponse.json({ error: "Too many uploads — please wait a few minutes." }, { status: 429 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const kind = String(form?.get("kind") ?? "") as PhotoKind;
  if (!(file instanceof File) || !PHOTO_KINDS.includes(kind)) {
    return NextResponse.json({ error: "Please choose a photo." }, { status: 400 });
  }
  if (survey.photos.length >= MAX_PHOTOS_PER_SURVEY) {
    return NextResponse.json({ error: "That's the maximum number of photos for one survey." }, { status: 400 });
  }
  if (survey.photos.filter((p) => p.kind === kind && !p.flagged).length >= MAX_PHOTOS_PER_KIND) {
    return NextResponse.json({ error: `You can add up to ${MAX_PHOTOS_PER_KIND} photos here.` }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const stored = await uploadSurveyPhoto(survey.id, bytes, file.type);
  if (!stored.ok) return NextResponse.json({ error: stored.error }, { status: 400 });

  const photo = await prisma.surveyPhoto.create({
    data: {
      surveyId: survey.id,
      kind,
      key: stored.key,
      bytes: bytes.byteLength,
      width: toInt(form!.get("width")),
      height: toInt(form!.get("height")),
    },
  });

  return NextResponse.json({ photo: { id: photo.id, kind, flagged: false, url: surveyPhotoUrl(photo.id, token) } });
}
