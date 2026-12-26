// Order types + option lists — safe to import from client components.
// Server reads/writes live in src/lib/orders-dal.ts.

export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Scheduled"
  | "Installed"
  | "Cancelled";

export const orderStatuses: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Scheduled",
  "Installed",
  "Cancelled",
];

export type OrderLineInput = {
  productId: string;
  category: "residential" | "commercial" | "accessories" | "solar" | "circuit-protectors" | "cables" | "covers" | "mounts" | "extra";
  name: string;
  unitPrice: number | null;
  quantity: number;
  options?: {
    cableLength?: string;
    installation?: "standard" | "none";
    /** Installation postcode — decides the local or standard installation price. */
    postcode?: string;
    /** Installation fee included in unitPrice (set from the DB by priceCart). */
    installFee?: number;
    /** Set by priceCart: the local price applied, and its area name. */
    installLocal?: boolean;
    installArea?: string;
  };
};

export type OrderItemRecord = {
  id: string;
  orderId: string;
  productId: string;
  category: string;
  name: string;
  unitPrice: number | null;
  quantity: number;
  options: unknown;
  /** Product SKU — not stored on the line; filled in by withSkus() for receipts. */
  sku?: string | null;
};

export type PaymentStatus = "Unpaid" | "Paid" | "Failed";

export const paymentStatuses: PaymentStatus[] = ["Unpaid", "Paid", "Failed"];

export type OrderRecord = {
  id: string;
  reference: string;
  status: OrderStatus;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string | null;
  address: string;
  addressLine2: string | null;
  city: string | null;
  postcode: string;
  notes: string | null;
  billingSameAsDelivery: boolean;
  billingAddress: string | null;
  billingAddressLine2: string | null;
  billingCity: string | null;
  billingPostcode: string | null;
  termsAcceptedAt: Date | null;
  subtotal: number;
  deliveryFee: number;
  paymentStatus: PaymentStatus;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  taxAmount: number | null;
  total: number | null;
  userId: string | null;
  createdAt: Date;
  updatedAt: Date;
  /** When someone on the team first opened it (Admin "unseen" badges). */
  seenAt?: Date | null;
};

export type OrderWithItems = OrderRecord & { items: OrderItemRecord[] };

// ─── Action / payload shapes (used by client components + the actions) ──────

export type PlaceOrderPayload = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** Optional business name. */
  company?: string;
  /** Delivery & installation address. */
  address: string;
  /** Apartment, suite, etc. */
  addressLine2?: string;
  city: string;
  postcode: string;
  /** When false, the billing* fields are required. */
  billingSameAsDelivery: boolean;
  billingAddress?: string;
  billingAddressLine2?: string;
  billingCity?: string;
  billingPostcode?: string;
  /** The Terms and Conditions of Sale tick box — re-checked on the server. */
  acceptedTerms: boolean;
  notes?: string;
  lines: OrderLineInput[];
  /** Honeypot — bots fill hidden fields; humans never see this input. */
  honeypot?: string;
};

export type PlaceOrderResult =
  | { ok: true; reference: string }
  | { ok: false; errors: Record<string, string> };

/** Which Stripe session a checkout category needs (see startCheckout). */
/** wallet = Express buttons (Dashboard-driven); card / paypal / klarna = one method, paid via our form. */
export type CheckoutKind = "wallet" | "card" | "paypal" | "klarna";

/** Server-priced totals for the checkout summary (GBP inc VAT). */
export type CheckoutTotals = {
  subtotal: number;
  deliveryFee: number;
  total: number;
  /** Ships by pallet (solar kit in the order) — set by the server. */
  pallet?: boolean;
};

export type StartCheckoutResult =
  | ({ ok: true; clientSecret: string; draftId: string } & CheckoutTotals)
  | { ok: false; error: string };

export type SaveCheckoutDetailsResult = { ok: true } | { ok: false; errors: Record<string, string> };

export type OrderActionResult = { ok: true } | { ok: false; error: string };
