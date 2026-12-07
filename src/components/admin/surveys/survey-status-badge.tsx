import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { SURVEY_STATUS_LABEL, type SurveyStatus } from "@/lib/surveys/types";

const tone: Record<SurveyStatus, { variant: "outline" | "default" | "success"; className?: string }> = {
  Draft: { variant: "outline", className: "text-muted-foreground" },
  Submitted: { variant: "default" },
  NeedsPhotos: { variant: "outline", className: "border-accent/40 bg-accent/10 text-accent-strong" },
  Approved: { variant: "success" },
};

export function SurveyStatusBadge({ status }: { status: SurveyStatus }) {
  const t = tone[status];
  return (
    <Badge variant={t.variant} className={cn(t.className)}>
      {SURVEY_STATUS_LABEL[status]}
    </Badge>
  );
}
