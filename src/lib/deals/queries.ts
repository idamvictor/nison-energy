import "server-only";

import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { CURRENT_DEAL, type DealOffer } from "@/lib/deals/current";

/**
 * Live prices for the deal's variants, read from their products by SKU — the
 * same price + installFee checkout charges (priceCart). Inactive or missing
 * products are left out, so the deal page drops them. Tagged with products, so
 * an admin price change refreshes it.
 */
export const getDealOffer = unstable_cache(
  async (): Promise<DealOffer> => {
    const skus = CURRENT_DEAL.variants.map((v) => v.sku);
    const rows = await prisma.product.findMany({
      where: { sku: { in: skus }, active: true },
      select: { id: true, sku: true, name: true, brand: true, price: true, installFee: true, cableLength: true, cardImage: true },
    });
    const offer: DealOffer = {};
    for (const variant of CURRENT_DEAL.variants) {
      const row = rows.find((r) => r.sku === variant.sku);
      if (!row || row.price == null) continue;
      const chargerPrice = Number(row.price);
      const installFee = Number(row.installFee ?? 0);
      offer[variant.key] = {
        productId: row.id,
        name: row.name,
        brand: row.brand,
        chargerPrice,
        installFee,
        total: Math.round((chargerPrice + installFee) * 100) / 100,
        cableLength: row.cableLength,
        image: row.cardImage || variant.image,
      };
    }
    return offer;
  },
  ["deal-offer"],
  // Tag-driven; the 5-minute ceiling only bounds staleness if a revalidate is ever missed.
  { tags: [CACHE_TAGS.products], revalidate: 300 },
);

/** Product ids that count as "the deal" (for marking deal leads Won when paid). */
export async function getDealProductIds(): Promise<string[]> {
  const offer = await getDealOffer();
  return Object.values(offer).map((v) => v!.productId);
}
