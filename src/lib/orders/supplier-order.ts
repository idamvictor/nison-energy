import "server-only";

// Supplier purchase order (Ocunio holds no stock): the team's own wording,
// word for word, filled in from an order. Staff get it by email on payment and
// forward it to the supplier; the admin order page can generate it again.

import { prisma } from "@/lib/db";
import type { OrderWithItems } from "@/lib/orders/types";

export type SupplierOrderLine = { name: string; sku: string; quantity: number };
export type SupplierOrder = { subject: string; text: string; html: string };

/** Product lines only — installation and other extras aren't supplier items. */
export async function supplierOrderLines(order: OrderWithItems): Promise<SupplierOrderLine[]> {
  const items = order.items.filter((item) => item.category !== "extra");
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((item) => item.productId) } },
    select: { id: true, sku: true },
  });
  const skuOf = new Map(products.map((p) => [p.id, p.sku?.trim() || ""]));
  return items.map((item) => {
    const cableLength = (item.options as { cableLength?: string } | null)?.cableLength;
    return {
      name: cableLength ? `${item.name} (${cableLength} cable)` : item.name,
      sku: skuOf.get(item.productId) || "—",
      quantity: item.quantity,
    };
  });
}

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The purchase order as plain text (copy / PDF) and plain HTML (email). */
export function supplierOrder(order: OrderWithItems, lines: SupplierOrderLine[]): SupplierOrder {
  const deliverTo = [`${order.firstName} ${order.lastName}`.trim(), order.company].filter(Boolean).join(", ");
  const address = [order.address, order.addressLine2, order.city, order.postcode].filter(Boolean).join(", ");

  // Paragraphs, each a list of lines (blank line between paragraphs).
  const paragraphs: string[][] = [
    ["Dear Sales Team,"],
    [`I would like to place an order for the following ${lines.length === 1 ? "item" : "items"}:`],
    ...lines.map((line) => [`Product name: ${line.name}`, `SKU: ${line.sku}`, `Quantity: ${line.quantity}`]),
    [`Purchase Order reference: ${order.reference}`],
    [`Please deliver to: ${deliverTo}`],
    [`Address: ${address}`],
    [
      "Confirm receipt of this order, along with the price, availability, and expected delivery date.",
      "Kind regards,",
    ],
    ["Tony Chinweze", "Business team", "Ocunio Energy"],
  ];

  return {
    subject: `Purchase Order ${order.reference} – Ocunio Energy`,
    text: paragraphs.map((p) => p.join("\n")).join("\n\n"),
    // Deliberately plain (no logo / admin links) so it can be forwarded as-is.
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#111">${paragraphs
      .map((p) => `<p style="margin:0 0 14px">${p.map(esc).join("<br>")}</p>`)
      .join("")}</div>`,
  };
}
