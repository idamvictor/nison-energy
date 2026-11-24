import "server-only";

import { prisma } from "@/lib/db";
import type { OrderWithItems } from "@/lib/orders/types";

/**
 * The order with each line's product SKU filled in (receipts, invoice, supplier
 * PO). Order lines store the product id, not the SKU, so it's looked up from
 * the catalog; extras (installation) and products without a SKU get null.
 */
export async function withSkus<T extends OrderWithItems>(order: T): Promise<T> {
  const ids = [...new Set(order.items.filter((i) => i.category !== "extra").map((i) => i.productId))];
  const products = ids.length
    ? await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, sku: true } })
    : [];
  const skuOf = new Map(products.map((p) => [p.id, p.sku?.trim() || null]));
  return {
    ...order,
    items: order.items.map((item) => ({
      ...item,
      sku: item.category === "extra" ? null : (skuOf.get(item.productId) ?? null),
    })),
  };
}
