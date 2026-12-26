import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mail, MapPin, Phone } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusSelect } from "@/components/admin/orders/order-status-select";
import { PaymentStatusBadge } from "@/components/admin/orders/payment-status-badge";
import { getOrder } from "@/lib/orders/queries";
import { supplierOrder, supplierOrderLines } from "@/lib/orders/supplier-order";
import { SupplierOrderCard } from "@/components/admin/orders/supplier-order-card";
import { OrderSurveyCard } from "@/components/admin/orders/order-survey-card";
import { getStaffEmails } from "@/lib/email/recipients";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { MarkSeen } from "@/components/admin/shared/mark-seen";
import { DeleteRecordButton } from "@/components/admin/shared/delete-record-button";
import type { OrderStatus } from "@/lib/orders/types";
import { formatCurrency } from "@/lib/currency";

function stripeDashboardUrl(paymentIntentId: string): string {
  const isLiveMode = process.env.STRIPE_SECRET_KEY?.includes("_live_") ?? false;
  return `https://dashboard.stripe.com/${isLiveMode ? "" : "test/"}payments/${paymentIntentId}`;
}

function formatDateTime(date: Date) {
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatOptions(options: unknown): string | null {
  if (!options || typeof options !== "object") return null;
  const o = options as {
    cableLength?: string;
    installation?: string;
    installFee?: number;
    installLocal?: boolean;
    installArea?: string;
    postcode?: string;
  };
  const parts: string[] = [];
  if (o.cableLength) parts.push(`${o.cableLength} cable`);
  if (o.installation === "standard") {
    parts.push("Standard installation");
    if (o.installLocal) {
      parts.push(`Local price${o.installArea ? ` (${o.installArea})` : ""}${typeof o.installFee === "number" ? ` £${o.installFee.toFixed(2)}` : ""}`);
    }
    if (o.postcode) parts.push(o.postcode);
  }
  if (o.installation === "none") parts.push("No installation");
  return parts.length > 0 ? parts.join(" · ") : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const order = await getOrder(id);
  return { title: order ? `${order.reference} | Admin` : "Order | Admin" };
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  const [po, staffEmails, me] = await Promise.all([
    supplierOrderLines(order).then((lines) => supplierOrder(order, lines)),
    getStaffEmails(),
    getCurrentUser(),
  ]);
  const myEmail = me?.email.toLowerCase() ?? "";
  const hasInstallation = order.items.some(
    (item) => (item.options as { installation?: string } | null)?.installation === "standard",
  );
  const defaultEmail = staffEmails.includes(myEmail) ? myEmail : (staffEmails[0] ?? "");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to orders
        </Link>
        <MarkSeen kind="order" id={order.id} />
        <div className="flex items-center gap-3">
          <PaymentStatusBadge status={order.paymentStatus} />
          <OrderStatusSelect
            orderId={order.id}
            initialStatus={order.status as OrderStatus}
          />
          {can(me?.role, "records.delete") && (
            <DeleteRecordButton kind="order" id={order.id} label={order.reference} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">{order.reference}</CardTitle>
              <p className="text-sm text-muted-foreground">
                Placed {formatDateTime(order.createdAt)}
              </p>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item) => {
                    const opts = formatOptions(item.options);
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <p className="font-medium text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.category}
                            {opts ? ` · ${opts}` : ""}
                          </p>
                        </TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell className="text-right">
                          {item.unitPrice != null
                            ? formatCurrency(item.unitPrice * item.quantity)
                            : "Quote"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="mt-4 flex flex-col gap-1.5 border-t border-border pt-4 text-sm">
                {order.total != null ? (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-muted-foreground">Subtotal</p>
                      <p className="text-foreground">{formatCurrency(order.subtotal)}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-muted-foreground">Delivery</p>
                      <p className="text-foreground">
                        {order.deliveryFee > 0 ? formatCurrency(order.deliveryFee) : "Free"}
                      </p>
                    </div>
                    {order.taxAmount != null && (
                      <div className="flex items-center justify-between">
                        <p className="text-muted-foreground">Tax</p>
                        <p className="text-foreground">{formatCurrency(order.taxAmount)}</p>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <p className="text-muted-foreground">Total paid</p>
                      <p className="font-heading text-lg font-semibold text-foreground">
                        {formatCurrency(order.total)}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <p className="text-muted-foreground">Delivery</p>
                      <p className="text-foreground">
                        {order.deliveryFee > 0 ? formatCurrency(order.deliveryFee) : "Free"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-muted-foreground">Total</p>
                      <p className="font-heading text-lg font-semibold text-foreground">
                        {formatCurrency(order.subtotal + order.deliveryFee)}
                      </p>
                    </div>
                  </>
                )}
                {order.stripePaymentIntentId && (
                  <a
                    href={stripeDashboardUrl(order.stripePaymentIntentId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    View payment in Stripe
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          <SupplierOrderCard
            orderId={order.id}
            reference={order.reference}
            subject={po.subject}
            text={po.text}
            staffEmails={staffEmails}
            defaultEmail={defaultEmail}
          />

          {hasInstallation && <OrderSurveyCard orderId={order.id} email={order.email} />}

          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground">{order.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Customer</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p className="font-medium text-foreground">
              {order.firstName} {order.lastName}
            </p>
            <a
              href={`mailto:${order.email}`}
              className="flex items-center gap-2 text-foreground hover:text-primary"
            >
              <Mail className="size-4 text-muted-foreground" />
              {order.email}
            </a>
            <a
              href={`tel:${order.phone.replace(/\s+/g, "")}`}
              className="flex items-center gap-2 text-foreground hover:text-primary"
            >
              <Phone className="size-4 text-muted-foreground" />
              {order.phone}
            </a>
            <div className="flex items-start gap-2 text-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Delivery &amp; installation</p>
                <p>
                  {order.company && (
                    <>
                      <span className="font-medium">{order.company}</span>
                      <br />
                    </>
                  )}
                  {order.address}
                  {order.addressLine2 && (
                    <>
                      <br />
                      {order.addressLine2}
                    </>
                  )}
                  {order.city && (
                    <>
                      <br />
                      {order.city}
                    </>
                  )}
                  <br />
                  {order.postcode}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">Billing</p>
                {order.billingSameAsDelivery ? (
                  <p>Same as delivery address</p>
                ) : (
                  <p>
                    {order.billingAddress}
                    {order.billingAddressLine2 && (
                      <>
                        <br />
                        {order.billingAddressLine2}
                      </>
                    )}
                    {order.billingCity && (
                      <>
                        <br />
                        {order.billingCity}
                      </>
                    )}
                    <br />
                    {order.billingPostcode}
                  </p>
                )}
              </div>
            </div>
            {order.termsAcceptedAt && (
              <p className="text-xs text-muted-foreground">
                Terms of Sale accepted{" "}
                {formatDateTime(order.termsAcceptedAt)}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
