import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { buildSurveyReportPdf } from "@/lib/pdf/survey-report";
import { getSurvey } from "@/lib/surveys/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Download one survey (details + all photos) as a PDF. Staff who can review surveys only. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!can(user?.role, "surveys.review")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const survey = await getSurvey(id);
  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdf = await buildSurveyReportPdf(survey);
  const slug = [survey.lastName || survey.firstName, survey.postcode || survey.id]
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return new Response(pdf as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="survey-${slug || "report"}.pdf"`,
      "Content-Length": String(pdf.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
