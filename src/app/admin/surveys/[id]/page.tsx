import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Mail, MapPin, Phone, ShoppingBag } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SurveyStatusBadge } from "@/components/admin/surveys/survey-status-badge";
import { SurveyReview, type ReviewGroup } from "@/components/admin/surveys/survey-review";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { MarkSeen } from "@/components/admin/shared/mark-seen";
import { DeleteRecordButton } from "@/components/admin/shared/delete-record-button";
import { getSurvey, surveyPhotoUrl } from "@/lib/surveys/queries";
import {
  CABLE_OPTIONS,
  PARKING_OPTIONS,
  formatMpan,
  photoRequests,
  type Parking,
  type SurveyStatus,
} from "@/lib/surveys/types";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const survey = await getSurvey(id);
  return { title: survey ? `Survey: ${survey.firstName} ${survey.lastName} | Admin` : "Survey | Admin" };
}

function formatDateTime(d: Date) {
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default async function AdminSurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePermission("surveys.review");
  const { id } = await params;
  const survey = await getSurvey(id);
  if (!survey) notFound();

  const status = survey.status as SurveyStatus;
  const parking = PARKING_OPTIONS.find((p) => p.key === survey.parking);
  const cable = CABLE_OPTIONS.find((c) => c.key === survey.cableRun);
  const groups: ReviewGroup[] = photoRequests(survey.parking as Parking | null).map((r) => ({
    kind: r.kind,
    title: r.title,
    required: r.required,
    notNeeded: r.kind === "gas-bond" && survey.noGas,
    photos: survey.photos
      .filter((p) => p.kind === r.kind)
      .map((p) => ({ id: p.id, url: surveyPhotoUrl(p.id), flagged: p.flagged })),
  }));
  const address = [survey.address, survey.addressLine2, survey.city, survey.postcode].filter(Boolean).join(", ");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/admin/surveys"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to surveys
        </Link>
        <MarkSeen kind="survey" id={survey.id} />
        <div className="flex items-center gap-3">
          <a
            href={`/api/admin/surveys/${survey.id}/pdf`}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Download className="size-4" />
            Download PDF
          </a>
          <SurveyStatusBadge status={status} />
          {can(me.role, "records.delete") && (
            <DeleteRecordButton kind="survey" id={survey.id} label={`${survey.firstName} ${survey.lastName}`} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              {survey.firstName} {survey.lastName}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {survey.submittedAt ? `Submitted ${formatDateTime(survey.submittedAt)}` : `Started ${formatDateTime(survey.createdAt)}`}
              {survey.reviewedAt && ` · Reviewed ${formatDateTime(survey.reviewedAt)}`}
            </p>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Row label="Charger" value={survey.charger} />
              <Row
                label="Parking"
                value={parking ? `${parking.title}${parking.eligible ? "" : " (not eligible for the grant)"}` : null}
              />
              <Row
                label="Cable run"
                value={cable ? `${cable.label} · ${cable.note}` : null}
              />
              <Row label="Gas supply" value={survey.noGas ? "No gas supply" : "Yes"} />
              <Row label="MPAN" value={survey.mpan ? formatMpan(survey.mpan) : null} mono />
              <Row label="Order reference" value={survey.orderRef} mono />
              <div className="sm:col-span-2">
                <Row label="Installation address" value={address} />
              </div>
            </dl>
            {survey.notes && (
              <div className="mt-4 border-t border-border pt-4">
                <dt className="text-xs font-medium text-muted-foreground">Anything else</dt>
                <dd className="mt-1 text-sm whitespace-pre-line text-foreground">{survey.notes}</dd>
              </div>
            )}
            {survey.reviewNote && (
              <div className="mt-4 border-t border-border pt-4">
                <dt className="text-xs font-medium text-muted-foreground">Last note sent to customer</dt>
                <dd className="mt-1 text-sm whitespace-pre-line text-foreground">{survey.reviewNote}</dd>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Contact</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <a
              href={`mailto:${survey.email}`}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-foreground transition-colors hover:bg-muted"
            >
              <Mail className="size-4 shrink-0" />
              <span className="truncate">{survey.email}</span>
            </a>
            <a
              href={`tel:${survey.phone.replace(/\s+/g, "")}`}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-foreground transition-colors hover:bg-muted"
            >
              <Phone className="size-4 shrink-0" />
              {survey.phone}
            </a>
            {survey.postcode && (
              <p className="flex items-center gap-2 px-3 py-2 text-muted-foreground">
                <MapPin className="size-4 shrink-0" />
                {survey.postcode}
              </p>
            )}
            {survey.orderId && (
              <Link
                href={`/admin/orders/${survey.orderId}`}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-foreground transition-colors hover:bg-muted"
              >
                <ShoppingBag className="size-4 shrink-0" />
                View linked order
              </Link>
            )}
          </CardContent>
        </Card>
      </div>

      <SurveyReview key={`${survey.status}-${survey.updatedAt.getTime()}`} surveyId={survey.id} status={status} groups={groups} customerName={survey.firstName} />
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string | null | undefined; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={`mt-0.5 text-sm text-foreground ${mono ? "font-mono" : ""}`}>{value || "—"}</dd>
    </div>
  );
}
