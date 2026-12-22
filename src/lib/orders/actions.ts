"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";

import { prisma } from "@/lib/db";
import { getCurrentUser, requirePermission } from "@/lib/auth/session";
import { createOrder, getOrder, toOrderRecord, validateContactDetails } from "@/lib/orders/queries";
import { supplierOrder, supplierOrderLines } from "@/lib/orders/supplier-order";
import { getStaffEmails } from "@/lib/email/recipients";
import { withSkus } from "@/lib/orders/skus";
import { priceCart, type PricedLine } from "@/lib/orders/pricing";
import { deliveryLabelFor } from "@/lib/orders/delivery";
import { checkUkPostcode } from "@/lib/postcode";
import { getInstallPricingConfig } from "@/lib/installation/queries";
import { quoteInstallation } from "@/lib/installation/pricing";
import type { Prisma } from "@/generated/prisma/client";
import { createNotification } from "@/lib/notifications/queries";
import { sendEmail } from "@/lib/email/client";
import { customerOrderStatusUpdate } from "@/lib/email/templates";
import { stripe } from "@/lib/stripe/client";
import { SITE_URL } from "@/lib/site";
import { checkRateLimit } from "@/lib/rate-limit/check";
import { getClientIp } from "@/lib/rate-limit/ip";
import { CACHE_TAGS } from "@/lib/cache/tags";
import {
  orderStatuses,
  type OrderActionResult,
  type OrderStatus,
  type PlaceOrderPayload,
  type PlaceOrderResult,
  type OrderLineInput,
  type SaveCheckoutDetailsResult,
  type StartCheckoutResult,
  type CheckoutKind,
} from "@/lib/orders/types";

// ─── Checkout ──────────────────────────────────────────────────────────────

// Shared guard for both checkout paths. Unlike the lead forms' honeypot (which
// fakes success to deceive spam bots harmlessly), a tripped checkout honeypot
// returns a real error — there's no safe "pretend this order was placed"
// outcome for a monetary transaction. Both PlaceOrderResult and
// CreateCheckoutSessionResult share the same `{ ok: false; errors }` shape.
async function checkoutGuard(
  payload: PlaceOrderPayload,
): Promise<{ ok: false; errors: Record<string, string> } | null> {
  if ((payload.honeypot ?? "").trim() !== "") {
    return { ok: false, errors: { lines: "Could not process your request." } };
  }
  const ip = await getClientIp();
  const allowed = await checkRateLimit(`checkout:${ip}`, { limit: 10, windowMs: 10 * 60_000 });
  if (!allowed) {
    return {
      ok: false,
      errors: { lines: "Too many attempts — please try again in a few minutes." },
    };
  }
  return null;
}

export async function placeOrder(
  payload: PlaceOrderPayload,
): Promise<PlaceOrderResult> {
  const blocked = await checkoutGuard(payload);
  if (blocked) return blocked;

  const result = await createOrder(payload);
  if (result.ok) {
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    revalidatePath("/account/orders");
  }
  return result;
}

/**
 * Opens a Stripe Checkout Session for the cart as soon as /checkout loads, so
 * the express wallet buttons (Apple Pay / Google Pay / PayPal) work before the
 * customer types anything. Prices come from the database (priceCart), never
 * the browser. The cart is held in a CheckoutDraft; the Order itself is only
 * created once Stripe confirms payment (src/lib/orders/fulfil.ts). Called
 * again (with the previous draft id) whenever the cart or extras change.
 */
export async function startCheckout(
  lines: OrderLineInput[],
  previousDraftId?: string,
  /** "wallet" = express + pay later (Dashboard-driven methods); "card" = card only. */
  kind: CheckoutKind = "wallet",
  /** keepCart: a product-page "buy now" — the success page leaves the basket alone. */
  opts?: { keepCart?: boolean },
): Promise<StartCheckoutResult> {
  const ip = await getClientIp();
  const allowed = await checkRateLimit(`checkout-start:${ip}`, { limit: 150, windowMs: 10 * 60_000 });
  if (!allowed) return { ok: false, error: "Too many attempts — please try again in a few minutes." };

  if (previousDraftId) await discardDraft(previousDraftId);

  const priced = await priceCart(lines);
  if (!priced.ok) return { ok: false, error: priced.error };
  const { cart } = priced;
  if (cart.hasQuoteOnly) {
    return { ok: false, error: "Some items don't have a fixed price yet — use “Place Order” instead." };
  }

  const user = await getCurrentUser();
  const draft = await prisma.checkoutDraft.create({
    data: {
      userId: user?.id ?? null,
      lines: cart.lines as unknown as Prisma.InputJsonValue,
      subtotal: cart.subtotal,
      deliveryFee: cart.deliveryFee,
    },
  });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      // Payment happens on our own /checkout page (Express Checkout + Payment
      // Element). No payment_method_types: Stripe shows whatever is switched
      // on in the Dashboard, so newly enabled methods appear automatically.
      ui_mode: "elements",
      // Card / PayPal / Klarna options are single-method sessions paid through
      // our form (PayPal and Klarna redirect to approve); the wallet session
      // stays Dashboard-driven so newly enabled wallets appear automatically.
      ...(kind !== "wallet" ? { payment_method_types: [kind] } : {}),
      line_items: cart.lines.map((line) => ({
        price_data: {
          currency: "gbp",
          product_data: { name: line.name },
          unit_amount: Math.round((line.unitPrice ?? 0) * 100),
        },
        quantity: line.quantity,
      })),
      // An inline rate (no Stripe objects) so test and live behave the same;
      // wallets show it in their sheet too.
      shipping_options: [
        {
          shipping_rate_data: {
            display_name: deliveryLabelFor(cart.pallet),
            type: "fixed_amount",
            // Tracked delivery (chargers, accessories): 1 to 3 days.
            // Specialist delivery (plug-in solar): 5 to 7 days.
            delivery_estimate: cart.pallet
              ? { minimum: { unit: "business_day", value: 5 }, maximum: { unit: "business_day", value: 7 } }
              : { minimum: { unit: "business_day", value: 1 }, maximum: { unit: "business_day", value: 3 } },
            fixed_amount: { amount: Math.round(cart.deliveryFee * 100), currency: "gbp" },
          },
        },
      ],
      // Wallets (express) supply the delivery address; the card path hands
      // over the address, email and phone from our form before confirming.
      shipping_address_collection: { allowed_countries: ["GB"] },
      billing_address_collection: "required",
      // Card / PayPal / Klarna: our form's phone is handed to Stripe, which needs collection on.
      // Wallets: off — the Express Checkout Element hides PayPal when a phone
      // is requested, so wallet orders arrive without one (email + address only).
      phone_number_collection: { enabled: kind !== "wallet" },
      customer_creation: "always",
      // No Stripe invoice — customers get our branded invoice email + PDF
      // (Stripe's would duplicate it and incurs an Invoicing fee in live mode).
      return_url: `${SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}${opts?.keepCart ? "&keep_cart=1" : ""}`,
      metadata: { draftId: draft.id },
    });
    if (!session.client_secret) throw new Error("Stripe did not return a client secret.");

    await prisma.checkoutDraft.update({
      where: { id: draft.id },
      data: { stripeCheckoutSessionId: session.id },
    });

    return {
      ok: true,
      clientSecret: session.client_secret,
      draftId: draft.id,
      subtotal: cart.subtotal,
      deliveryFee: cart.deliveryFee,
      pallet: cart.pallet,
      total: cart.total,
    };
  } catch {
    await prisma.checkoutDraft.delete({ where: { id: draft.id } }).catch(() => {});
    return {
      ok: false,
      error: "Could not start payment. Please try again, or message us on WhatsApp and we'll help.",
    };
  }
}

/**
 * Card path: validates the checkout form and stores it on the draft just
 * before the customer confirms, so the Order is created with exactly these
 * details. (Express wallets skip this — their details come from Stripe.)
 */
export async function saveCheckoutDetails(
  draftId: string,
  payload: PlaceOrderPayload,
): Promise<SaveCheckoutDetailsResult> {
  const blocked = await checkoutGuard(payload);
  if (blocked) return blocked;

  const contact = validateContactDetails(payload);
  if (!contact.ok) return contact;

  const draft = await prisma.checkoutDraft.findUnique({ where: { id: draftId } });
  if (!draft) return { ok: false, errors: { lines: "Your checkout expired — please refresh the page." } };

  // Installation orders need a real UK postcode for the installer.
  const lines = draft.lines as unknown as PricedLine[];
  if (lines.some((l) => l.options?.installation === "standard")) {
    const check = await checkUkPostcode(contact.details.postcode);
    if (!check.valid) return { ok: false, errors: { postcode: check.reason } };
    contact.details.postcode = check.postcode;

    // The session was priced for the installation postcode in the basket. If
    // the delivery postcode is priced differently, the customer must see the
    // new total first (the page reopens the session when the postcode changes).
    const installLines = lines.filter((l) => l.options?.installation === "standard");
    const [config, rows] = await Promise.all([
      getInstallPricingConfig(),
      prisma.product.findMany({
        where: { id: { in: installLines.map((l) => l.productId) } },
        select: { id: true, installFee: true },
      }),
    ]);
    const standard = new Map(rows.map((r) => [r.id, Number(r.installFee ?? 0)]));
    const changed = installLines.some(
      (l) =>
        quoteInstallation(standard.get(l.productId) ?? 0, check.postcode, config).fee !==
        (l.options?.installFee ?? standard.get(l.productId) ?? 0),
    );
    if (changed) {
      return {
        ok: false,
        errors: { postcode: "Your installation price has changed for this postcode. Please check your new total." },
      };
    }
  }

  await prisma.checkoutDraft.update({
    where: { id: draftId },
    data: {
      details: {
        ...contact.details,
        termsAcceptedAt: new Date().toISOString(),
      } as unknown as Prisma.InputJsonValue,
    },
  });
  return { ok: true };
}

/** Expires a superseded session and drops its draft (cart changed, page left). */
async function discardDraft(draftId: string): Promise<void> {
  const draft = await prisma.checkoutDraft.findUnique({ where: { id: draftId } });
  if (!draft) return;
  if (draft.stripeCheckoutSessionId) {
    try {
      const session = await stripe.checkout.sessions.retrieve(draft.stripeCheckoutSessionId);
      if (session.status !== "open") return; // completed/expired — fulfilment owns it
      await stripe.checkout.sessions.expire(session.id);
    } catch {
      return;
    }
  }
  await prisma.checkoutDraft.delete({ where: { id: draftId } }).catch(() => {});
}

// ─── Admin ─────────────────────────────────────────────────────────────────

export async function updateOrderStatus(
  id: string,
  status: string,
): Promise<OrderActionResult> {
  await requirePermission("orders.edit");
  if (!orderStatuses.includes(status as OrderStatus)) {
    return { ok: false, error: "Unknown status." };
  }
  const order = toOrderRecord(
    await prisma.order.update({
      where: { id },
      data: { status: status as OrderStatus },
      include: { items: true },
    }),
  );

  if (status !== "Pending") {
    await createNotification({
      userId: order.userId,
      kind: "order",
      title: `Order ${order.reference} is now ${status}`,
      href: "/account/orders",
    });
    after(async () => {
      await sendEmail({
        to: order.email,
        ...(await customerOrderStatusUpdate(await withSkus(order))),
      });
    });
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin");
  revalidatePath("/account/orders");
  revalidatePath("/account/inbox");
  revalidateTag(CACHE_TAGS.orders, { expire: 0 });
  return { ok: true };
}

/**
 * Email this order's supplier purchase order to one staff member, to forward
 * to the supplier. Only team emails are allowed; the PO is rebuilt here from
 * the order, never taken from the client.
 */
export async function sendSupplierOrderToStaff(orderId: string, email: string): Promise<OrderActionResult> {
  await requirePermission("orders.edit");
  const to = email.trim().toLowerCase();
  if (!(await getStaffEmails()).includes(to)) return { ok: false, error: "Choose a staff email." };
  const order = await getOrder(orderId);
  if (!order) return { ok: false, error: "Order not found." };
  const po = supplierOrder(order, await supplierOrderLines(order));
  await sendEmail({ to, subject: po.subject, html: po.html });
  return { ok: true };
}

/**
 * Installation fee per product (from the DB) — lets the cart and checkout show
 * charger and installation separately, even for basket lines saved before the
 * fee was stored with them.
 */
export async function getInstallFees(productIds: string[]): Promise<Record<string, number>> {
  const ids = Array.isArray(productIds)
    ? [...new Set(productIds.filter((id) => typeof id === "string" && id.length < 200))].slice(0, 50)
    : [];
  if (ids.length === 0) return {};
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, installFee: { not: null } },
    select: { id: true, installFee: true },
  });
  return Object.fromEntries(rows.map((r) => [r.id, Number(r.installFee)]));
}
