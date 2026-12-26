import type { Metadata } from "next";

import { SurveysTableView, type AdminSurveyRow } from "@/components/admin/surveys/surveys-table-view";
import { requirePermission } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { getSurveys } from "@/lib/surveys/queries";
import { missingPhotoKinds, type SurveyStatus } from "@/lib/surveys/types";

export const metadata: Metadata = { title: "Virtual surveys | Admin" };

export default async function AdminSurveysPage() {
  const me = await requirePermission("surveys.review");
  const surveys = await getSurveys();
  const rows: AdminSurveyRow[] = surveys.map((s) => {
    const required = s.noGas ? 4 : 5;
    return {
      id: s.id,
      name: `${s.firstName} ${s.lastName}`.trim(),
      email: s.email,
      phone: s.phone,
      charger: s.charger ?? "",
      postcode: s.postcode ?? "",
      photosRequired: required,
      photosDone: required - missingPhotoKinds(s.photos, s.noGas).length,
      photoCount: s.photos.length,
      status: s.status as SurveyStatus,
      submittedAt: s.submittedAt?.toISOString() ?? null,
      updatedAt: s.updatedAt.toISOString(),
      unseen: s.status === "Submitted" && s.seenAt == null,
    };
  });
  return <SurveysTableView surveys={rows} canDelete={can(me.role, "records.delete")} />;
}
