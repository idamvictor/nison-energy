"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { prisma } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { checkPermission, NOT_ALLOWED } from "@/lib/auth/session";
import { isUkDistrict, splitDistricts } from "@/lib/installation/pricing";

export type InstallPricingResult = { ok: true; warning?: string } | { ok: false; error: string };

function refresh() {
  revalidateTag(CACHE_TAGS.installPricing, { expire: 0 });
  revalidatePath("/admin/installation-pricing");
}

/** The local price (inc VAT) and the on/off switch. */
export async function saveInstallPricing(input: { localPrice: number; enabled: boolean }): Promise<InstallPricingResult> {
  if (!(await checkPermission("products.pricing"))) return { ok: false, error: NOT_ALLOWED };
  const localPrice = Math.round(Number(input.localPrice) * 100) / 100;
  if (!Number.isFinite(localPrice) || localPrice <= 0 || localPrice > 10000) {
    return { ok: false, error: "Enter a local price in pounds, for example 420." };
  }
  await prisma.installationPricing.upsert({
    where: { id: "default" },
    create: { id: "default", localPrice, enabled: Boolean(input.enabled) },
    update: { localPrice, enabled: Boolean(input.enabled) },
  });
  refresh();
  return { ok: true };
}

/** Creates (no id) or updates an area. Districts come as free text: "SG1, SG2 SG3". */
export async function saveInstallArea(input: {
  id?: string;
  name: string;
  districts: string;
  note?: string;
  active: boolean;
}): Promise<InstallPricingResult> {
  if (!(await checkPermission("products.pricing"))) return { ok: false, error: NOT_ALLOWED };
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Give the area a name, for example Stevenage." };
  const districts = splitDistricts(input.districts);
  if (districts.length === 0) return { ok: false, error: "Add at least one postcode district, for example SG1." };
  const bad = districts.filter((d) => !isUkDistrict(d));
  if (bad.length > 0) {
    return {
      ok: false,
      error: `These aren't postcode districts: ${bad.join(", ")}. Use the first half of a postcode, for example SG1 or SW1A.`,
    };
  }

  const clash = await prisma.installationArea.findFirst({
    where: { name: { equals: name, mode: "insensitive" }, ...(input.id ? { NOT: { id: input.id } } : {}) },
  });
  if (clash) return { ok: false, error: `There's already an area called “${clash.name}”.` };

  const data = { name, districts, note: input.note?.trim() || null, active: Boolean(input.active) };
  if (input.id) {
    await prisma.installationArea.update({ where: { id: input.id }, data });
  } else {
    const last = await prisma.installationArea.aggregate({ _max: { sortOrder: true } });
    await prisma.installationArea.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
  }

  // Not an error — a district may sit in two areas — but worth knowing.
  const others = await prisma.installationArea.findMany({
    where: { districts: { hasSome: districts }, ...(input.id ? { NOT: { id: input.id } } : { NOT: { name } }) },
    select: { name: true, districts: true },
  });
  const shared = others.flatMap((o) => o.districts.filter((d) => districts.includes(d)).map((d) => `${d} (${o.name})`));
  refresh();
  return shared.length > 0 ? { ok: true, warning: `Also listed in another area: ${shared.join(", ")}.` } : { ok: true };
}

export async function deleteInstallArea(id: string): Promise<InstallPricingResult> {
  if (!(await checkPermission("products.pricing"))) return { ok: false, error: NOT_ALLOWED };
  await prisma.installationArea.delete({ where: { id } }).catch(() => {});
  refresh();
  return { ok: true };
}
