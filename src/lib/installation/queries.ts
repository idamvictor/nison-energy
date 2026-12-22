import "server-only";

import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache/tags";
import type { InstallPricingConfig } from "@/lib/installation/pricing";

/** Used until the settings row exists (it's created by the seed). */
const DEFAULT_LOCAL_PRICE = 420;

export type AdminInstallArea = {
  id: string;
  name: string;
  districts: string[];
  note: string | null;
  sortOrder: number;
  active: boolean;
};

/**
 * The public pricing config: the local price and the active areas' districts.
 * Read by priceCart (what's charged) and /api/installation-pricing (what's shown).
 */
export const getInstallPricingConfig = unstable_cache(
  async (): Promise<InstallPricingConfig> => {
    const [settings, areas] = await Promise.all([
      prisma.installationPricing.findUnique({ where: { id: "default" } }),
      prisma.installationArea.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { name: true, districts: true },
      }),
    ]);
    return {
      enabled: settings?.enabled ?? false,
      localPrice: settings ? Number(settings.localPrice) : DEFAULT_LOCAL_PRICE,
      areas,
    };
  },
  ["install-pricing"],
  { tags: [CACHE_TAGS.installPricing], revalidate: 300 },
);

/** Everything the admin page edits (inactive areas included). */
export async function getInstallPricingAdmin(): Promise<{
  localPrice: number;
  enabled: boolean;
  areas: AdminInstallArea[];
}> {
  const [settings, areas] = await Promise.all([
    prisma.installationPricing.findUnique({ where: { id: "default" } }),
    prisma.installationArea.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  return {
    localPrice: settings ? Number(settings.localPrice) : DEFAULT_LOCAL_PRICE,
    enabled: settings?.enabled ?? false,
    areas: areas.map((a) => ({
      id: a.id,
      name: a.name,
      districts: a.districts,
      note: a.note,
      sortOrder: a.sortOrder,
      active: a.active,
    })),
  };
}
