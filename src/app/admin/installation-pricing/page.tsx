import type { Metadata } from "next";
import { MapPin } from "lucide-react";

import { InstallPricingEditor } from "@/components/admin/installation-pricing/install-pricing-editor";
import { requirePermission } from "@/lib/auth/session";
import { getInstallPricingAdmin } from "@/lib/installation/queries";

export const metadata: Metadata = { title: "Installation pricing | Admin" };

export default async function InstallationPricingPage() {
  await requirePermission("products.pricing");
  const data = await getInstallPricingAdmin();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <MapPin className="size-5" />
        </span>
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">Installation pricing</h2>
          <p className="text-sm text-muted-foreground">
            Installation costs each charger&apos;s own installation fee (set in the catalogue), or the local price
            below when the customer&apos;s postcode district is in an active area.
          </p>
        </div>
      </div>
      <InstallPricingEditor initial={data} />
    </div>
  );
}
