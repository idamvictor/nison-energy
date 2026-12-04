import "server-only";

import { revalidateTag } from "next/cache";

import { prisma } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { DEAL_AREA } from "@/lib/deals/current";
import { getDealProductIds } from "@/lib/deals/queries";
import type { OrderWithItems } from "@/lib/orders/types";

/**
 * A paid order containing a deal charger closes that customer's open Deal of
 * the Month lead as Won (matched by email), so admin shows which deal leads
 * converted. No customer email — they've just had their invoice.
 */
export async function markDealLeadWon(order: OrderWithItems): Promise<void> {
  const dealIds = await getDealProductIds();
  if (!order.items.some((item) => dealIds.includes(item.productId))) return;

  const { count } = await prisma.lead.updateMany({
    where: {
      email: { equals: order.email, mode: "insensitive" },
      areaOfEnquiry: DEAL_AREA,
      status: { in: ["New", "Contacted", "Quoted"] },
    },
    data: { status: "Won" },
  });
  if (count === 0) return;
  try {
    revalidateTag(CACHE_TAGS.leads, { expire: 0 });
  } catch {
    // Can run while the success page renders, where revalidation isn't allowed;
    // the leads cache's TTL catches up instead.
  }
}
