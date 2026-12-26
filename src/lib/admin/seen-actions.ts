"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { checkPermission } from "@/lib/auth/session";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { markSeen } from "@/lib/admin/badges";

export type SeenKind = "lead" | "order" | "quote" | "survey";

const LIST_PATH: Record<SeenKind, string> = {
  lead: "/admin/leads",
  order: "/admin/orders",
  quote: "/admin/quotes",
  survey: "/admin/surveys",
};

/** A team member opened this record: it stops counting as "unseen". */
export async function markRecordSeen(kind: SeenKind, id: string): Promise<void> {
  if (!(await checkPermission("admin.access"))) return;
  if (typeof id !== "string" || !id || !(kind in LIST_PATH)) return;
  const changed = await markSeen(kind, id);
  if (!changed) return;
  revalidatePath(LIST_PATH[kind]);
  if (kind === "lead") revalidateTag(CACHE_TAGS.leads, { expire: 0 });
  if (kind === "order") revalidateTag(CACHE_TAGS.orders, { expire: 0 });
  if (kind === "quote") revalidateTag(CACHE_TAGS.quotes, { expire: 0 });
}
