import type { Metadata } from "next";
import { Suspense } from "react";

import { SiteHeader } from "@/components/shared/site-header";
import { TrustBar } from "@/components/shared/trust-bar";
import { CablesCatalog } from "@/components/cables/cables-catalog";
import { HelpSection } from "@/components/shared/help-section";
import { SiteFooter } from "@/components/shared/site-footer";
import { CablesDefaultHero, CablesHero } from "@/components/cables/cables-hero";
import { getCableCatalog, getCircuitProtectorCatalog } from "@/lib/catalog/queries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Trade Counter | Ocunio Energy",
  description:
    "Trade Counter for EV charger installers: EV Ultra cables, meter tails, install kits, cable management and circuit protection.",
};

export default async function CablesPage() {
  const [products, circuitProtectors] = await Promise.all([getCableCatalog(), getCircuitProtectorCatalog()]);
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <TrustBar />
      <main className="flex-1">
        <Suspense fallback={<CablesDefaultHero />}>
          <CablesHero />
        </Suspense>
        <Suspense fallback={null}>
          <CablesCatalog products={products} circuitProtectors={circuitProtectors} />
        </Suspense>
        <HelpSection />
      </main>
      <SiteFooter />
    </div>
  );
}
