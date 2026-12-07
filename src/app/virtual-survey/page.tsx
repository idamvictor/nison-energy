import type { Metadata } from "next";

import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { SurveyApp } from "@/components/survey/survey-app";
import { getSurveyChargers } from "@/app/virtual-survey/chargers";

export const metadata: Metadata = {
  title: "Virtual Home Survey | Ocunio Energy",
  description:
    "Get your EV charger installation confirmed without a site visit: add a few photos and details, and our engineers carry out a desktop survey of your property.",
};

export default async function VirtualSurveyPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const [chargers, { ref }] = await Promise.all([getSurveyChargers(), searchParams]);
  // Order reference from the order email / checkout link — pre-fills step 1.
  const orderRef = typeof ref === "string" ? ref.replace(/[^A-Za-z0-9-]/g, "").slice(0, 40) : undefined;
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <SurveyApp chargers={chargers} initialOrderRef={orderRef} />
      </main>
      <SiteFooter />
    </div>
  );
}
