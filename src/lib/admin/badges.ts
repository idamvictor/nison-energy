import "server-only";

import { prisma } from "@/lib/db";
import { can } from "@/lib/auth/permissions";
import { getPendingPriceReviewCount } from "@/lib/pricing-review/queries";
import type { AdminBadgeCounts } from "@/lib/admin/badge-types";

/**
 * Unseen counts for the admin sidebar. Plain indexed counts, never cached, so
 * opening a record (markSeen) or a new enquiry shows up on the next fetch.
 */
export async function getAdminBadgeCounts(role: string | null | undefined): Promise<AdminBadgeCounts> {
  const [leads, orders, quotes, surveys, priceReviews] = await Promise.all([
    prisma.lead.count({ where: { seenAt: null } }),
    prisma.order.count({ where: { seenAt: null } }),
    prisma.quoteDocument.count({ where: { seenAt: null } }),
    can(role, "surveys.review") ? prisma.survey.count({ where: { seenAt: null, status: "Submitted" } }) : 0,
    can(role, "prices.manage") ? getPendingPriceReviewCount() : 0,
  ]);
  return { leads, orders, quotes, surveys, priceReviews };
}

type SeenModel = "lead" | "order" | "quote" | "survey";

/** Mark a record as opened by the team (first open only). True if it changed. */
export async function markSeen(model: SeenModel, id: string): Promise<boolean> {
  const where = { id, seenAt: null };
  const data = { seenAt: new Date() };
  try {
    const { count } =
      model === "lead"
        ? await prisma.lead.updateMany({ where, data })
        : model === "order"
          ? await prisma.order.updateMany({ where, data })
          : model === "quote"
            ? await prisma.quoteDocument.updateMany({ where, data })
            : await prisma.survey.updateMany({ where, data });
    return count > 0;
  } catch (err) {
    // Never break the page over a badge.
    console.error("[markSeen]", model, id, err);
    return false;
  }
}
