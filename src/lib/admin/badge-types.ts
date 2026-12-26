/** Admin sidebar badge numbers (client-safe type). */
export type AdminBadgeCounts = {
  /** Leads nobody on the team has opened yet. */
  leads: number;
  /** Orders nobody has opened yet. */
  orders: number;
  /** Quotes nobody has opened yet. */
  quotes: number;
  /** Submitted surveys nobody has opened yet (drafts never count). */
  surveys: number;
  /** Client price-review submissions waiting for approval (Super admin only). */
  priceReviews: number;
};

export const EMPTY_BADGE_COUNTS: AdminBadgeCounts = { leads: 0, orders: 0, quotes: 0, surveys: 0, priceReviews: 0 };
