import type { Metadata } from "next";

import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { DealFlow } from "@/components/deals/deal-flow";
import { CURRENT_DEAL } from "@/lib/deals/current";
import { getDealOffer } from "@/lib/deals/queries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Deal of the Month: VCHRGD Seven Fully Installed | Ocunio Energy",
  description:
    "December's Top Pick: the VCHRGD Seven 7.4kW home EV charger, tethered or untethered, fully installed with a free EV charging cable bag.",
};

export default async function DealsPage() {
  // Live DB prices (charger + standard installation) — exactly what checkout charges.
  const offer = await getDealOffer();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <DealFlow deal={CURRENT_DEAL} offer={offer} />
      </main>
      <SiteFooter />
    </div>
  );
}
