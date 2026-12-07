import type { Metadata } from "next";

import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { SurveyApp } from "@/components/survey/survey-app";
import { getSurveyChargers } from "@/app/virtual-survey/chargers";
import { findSurveyByToken, toSurveyView } from "@/lib/surveys/queries";

// Private resume link — never indexed or cached.
export const metadata: Metadata = {
  title: "Your Virtual Home Survey | Ocunio Energy",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ResumeSurveyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [survey, chargers] = await Promise.all([findSurveyByToken(token), getSurveyChargers()]);
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        {survey ? (
          <SurveyApp chargers={chargers} initialToken={token} initialSurvey={toSurveyView(survey, token)} />
        ) : (
          <SurveyApp chargers={chargers} linkInvalid />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
