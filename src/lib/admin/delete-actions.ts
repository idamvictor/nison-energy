"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { prisma } from "@/lib/db";
import { checkPermission, NOT_ALLOWED } from "@/lib/auth/session";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { deleteDocument, deleteSurveyPhoto } from "@/lib/media/queries";

// Permanent deletes for test-data clean-up (Admin ▸ Orders / Leads / Surveys /
// Quotes). Super admin only ("records.delete"); the UI asks them to type
// "delete" first. Stripe payments and sent emails are not touched.

export type DeleteRecordsResult = { ok: true; deleted: number } | { ok: false; error: string };

const MAX_IDS = 200;

function cleanIds(ids: unknown): string[] | null {
  if (!Array.isArray(ids)) return null;
  const list = [...new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0))];
  return list.length > 0 && list.length <= MAX_IDS ? list : null;
}

async function guard(ids: unknown): Promise<{ ids: string[] } | { error: string }> {
  if (!(await checkPermission("records.delete"))) return { error: NOT_ALLOWED };
  const list = cleanIds(ids);
  if (!list) return { error: `Select between 1 and ${MAX_IDS} records.` };
  return { ids: list };
}

function refreshAdmin(listPath: string) {
  revalidatePath(listPath);
  revalidatePath("/admin", "layout");
}

function failed(err: unknown): DeleteRecordsResult {
  console.error("[delete-records]", err);
  return { ok: false, error: "Something went wrong deleting. Please try again." };
}

/** Orders and their items (items cascade). */
export async function deleteOrders(ids: string[]): Promise<DeleteRecordsResult> {
  const g = await guard(ids);
  if ("error" in g) return { ok: false, error: g.error };
  try {
    const { count } = await prisma.order.deleteMany({ where: { id: { in: g.ids } } });
    revalidateTag(CACHE_TAGS.orders, { expire: 0 });
    refreshAdmin("/admin/orders");
    revalidatePath("/account/orders");
    return { ok: true, deleted: count };
  } catch (err) {
    return failed(err);
  }
}

/** Leads (enquiries, deal leads, guide leads). */
export async function deleteLeads(ids: string[]): Promise<DeleteRecordsResult> {
  const g = await guard(ids);
  if ("error" in g) return { ok: false, error: g.error };
  try {
    const { count } = await prisma.lead.deleteMany({ where: { id: { in: g.ids } } });
    revalidateTag(CACHE_TAGS.leads, { expire: 0 });
    refreshAdmin("/admin/leads");
    return { ok: true, deleted: count };
  } catch (err) {
    return failed(err);
  }
}

/** Surveys, plus their private photo files (photo rows cascade). */
export async function deleteSurveys(ids: string[]): Promise<DeleteRecordsResult> {
  const g = await guard(ids);
  if ("error" in g) return { ok: false, error: g.error };
  try {
    const photos = await prisma.surveyPhoto.findMany({
      where: { surveyId: { in: g.ids } },
      select: { key: true },
    });
    const { count } = await prisma.survey.deleteMany({ where: { id: { in: g.ids } } });
    // Files last: a failed file delete only leaves an orphan in storage.
    await Promise.all(photos.map((p) => deleteSurveyPhoto(p.key).catch(() => {})));
    refreshAdmin("/admin/surveys");
    return { ok: true, deleted: count };
  } catch (err) {
    return failed(err);
  }
}

/** Quotes, plus their PDF files. */
export async function deleteQuotes(ids: string[]): Promise<DeleteRecordsResult> {
  const g = await guard(ids);
  if ("error" in g) return { ok: false, error: g.error };
  try {
    const quotes = await prisma.quoteDocument.findMany({
      where: { id: { in: g.ids } },
      select: { fileKey: true },
    });
    const { count } = await prisma.quoteDocument.deleteMany({ where: { id: { in: g.ids } } });
    await Promise.all(quotes.map((q) => deleteDocument(q.fileKey).catch(() => {})));
    revalidateTag(CACHE_TAGS.quotes, { expire: 0 });
    refreshAdmin("/admin/quotes");
    revalidatePath("/account/quotes");
    return { ok: true, deleted: count };
  } catch (err) {
    return failed(err);
  }
}
