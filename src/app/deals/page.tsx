import type { Metadata } from "next";

import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { DealFlow } from "@/components/deals/deal-flow";
import { CURRENT_DEAL } from "@/lib/deals/current";

export const metadata: Metadata = {
  title: "Deal of the Month: VCHRGD Seven £880 Fully Installed | Ocunio Energy",
  description:
    "December's Top Pick: the VCHRGD Seven 7.4kW home EV charger, tethered or untethered, fully installed for £880 inc VAT with a free EV charging cable bag.",
};

export default function DealsPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <DealFlow deal={CURRENT_DEAL} />
      </main>
      <SiteFooter />
    </div>
  );
}
