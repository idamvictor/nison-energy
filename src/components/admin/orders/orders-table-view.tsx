"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { PaymentStatusBadge } from "@/components/admin/orders/payment-status-badge";
import {
  orderStatuses,
  paymentStatuses,
  type OrderStatus,
  type OrderWithItems,
  type PaymentStatus,
} from "@/lib/orders/types";
import { formatCurrency } from "@/lib/currency";
import { StatStrip, UnseenDot } from "@/components/admin/shared/stat-strip";
import { BulkDeleteBar, SelectCheckbox, useRowSelection } from "@/components/admin/shared/bulk-delete";

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function OrdersTableView({ orders, canDelete = false }: { orders: OrderWithItems[]; canDelete?: boolean }) {
  const [query, setQuery] = useState("");
  const [unseenOnly, setUnseenOnly] = useState(false);
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "all">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (unseenOnly && order.seenAt) return false;
      const matchesStatus = status === "all" || order.status === status;
      const matchesPaymentStatus =
        paymentStatus === "all" || order.paymentStatus === paymentStatus;
      const haystack =
        `${order.reference} ${order.firstName} ${order.lastName} ${order.email}`.toLowerCase();
      return matchesStatus && matchesPaymentStatus && (q === "" || haystack.includes(q));
    });
  }, [orders, query, status, paymentStatus, unseenOnly]);

  const selection = useRowSelection(filtered.map((o) => o.id));
  const paid = orders.filter((o) => o.paymentStatus === "Paid");
  const filterBy = (s: OrderStatus) => {
    const on = !(status === s && paymentStatus === "Paid");
    setUnseenOnly(false);
    setStatus(on ? s : "all");
    setPaymentStatus(on ? "Paid" : "all");
  };
  const isFilter = (s: OrderStatus) => status === s && paymentStatus === "Paid" && !unseenOnly;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-base font-semibold text-foreground">Orders</h2>
        <p className="text-sm text-muted-foreground">
          {orders.length} {orders.length === 1 ? "order" : "orders"} placed through checkout.
        </p>
      </div>

      <StatStrip
        cards={[
          {
            label: "Not opened yet",
            value: orders.filter((o) => !o.seenAt).length,
            attention: true,
            active: unseenOnly,
            onClick: () => {
              setStatus("all");
              setPaymentStatus("all");
              setUnseenOnly(!unseenOnly);
            },
          },
          { label: "Paid, to confirm", hint: "status Pending", value: paid.filter((o) => o.status === "Pending").length, attention: true, active: isFilter("Pending"), onClick: () => filterBy("Pending") },
          { label: "Confirmed", hint: "to schedule", value: paid.filter((o) => o.status === "Confirmed").length, attention: true, active: isFilter("Confirmed"), onClick: () => filterBy("Confirmed") },
          { label: "Scheduled", hint: "to install", value: paid.filter((o) => o.status === "Scheduled").length, active: isFilter("Scheduled"), onClick: () => filterBy("Scheduled") },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders…"
            className="pl-8"
          />
        </div>

        <Select
          value={status}
          onValueChange={(value) => value && setStatus(value as OrderStatus | "all")}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {orderStatuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={paymentStatus}
          onValueChange={(value) => value && setPaymentStatus(value as PaymentStatus | "all")}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All payments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All payments</SelectItem>
            {paymentStatuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {canDelete && <BulkDeleteBar kind="order" selection={selection} />}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border py-16 text-center">
          <p className="text-sm font-medium text-foreground">No orders found</p>
          <p className="text-sm text-muted-foreground">Try a different search or status filter.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                {canDelete && (
                  <TableHead className="w-10">
                    <SelectCheckbox
                      label="Select all orders"
                      checked={selection.allSelected}
                      indeterminate={selection.someSelected}
                      onChange={selection.toggleAll}
                    />
                  </TableHead>
                )}
                <TableHead>Reference</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Placed</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((order) => (
                <TableRow key={order.id} data-state={selection.isSelected(order.id) ? "selected" : undefined}>
                  {canDelete && (
                    <TableCell>
                      <SelectCheckbox
                        label={`Select order ${order.reference}`}
                        checked={selection.isSelected(order.id)}
                        onChange={() => selection.toggle(order.id)}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    {!order.seenAt && <UnseenDot />}
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className={`text-foreground hover:text-primary hover:underline ${order.seenAt ? "font-medium" : "font-bold"}`}
                    >
                      {order.reference}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="text-foreground">
                      {order.firstName} {order.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">{order.email}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {order.items.reduce((n, i) => n + i.quantity, 0)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(order.createdAt)}
                  </TableCell>
                  <TableCell className="font-heading font-semibold text-primary">
                    {formatCurrency(order.subtotal)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={order.status as OrderStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
