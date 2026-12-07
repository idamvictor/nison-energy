import Link from "next/link";
import { ClipboardCheck } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SurveyStatusBadge } from "@/components/admin/surveys/survey-status-badge";
import { getSurveyForOrder } from "@/lib/surveys/queries";
import type { SurveyStatus } from "@/lib/surveys/types";

/** Virtual survey status for an installation order (matched by order id, else email). */
export async function OrderSurveyCard({ orderId, email }: { orderId: string; email: string }) {
  const survey = await getSurveyForOrder(orderId, email);
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2">
          <ClipboardCheck className="size-4 text-muted-foreground" />
          Virtual survey
        </CardTitle>
        {survey && <SurveyStatusBadge status={survey.status as SurveyStatus} />}
      </CardHeader>
      <CardContent className="text-sm">
        {survey ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-muted-foreground">
              {survey.photos.length} photo{survey.photos.length === 1 ? "" : "s"}
              {survey.submittedAt
                ? ` · submitted ${survey.submittedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
                : " · not submitted yet"}
              {survey.orderId !== orderId && " · matched by email"}
            </p>
            <Link href={`/admin/surveys/${survey.id}`} className="font-medium text-primary-ink hover:underline">
              Open survey →
            </Link>
          </div>
        ) : (
          <p className="text-muted-foreground">
            Not started yet. The customer can complete it at{" "}
            <span className="font-mono text-foreground">/virtual-survey</span>.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
