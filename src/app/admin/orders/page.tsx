import type { Metadata } from "next";

import { OrdersTableView } from "@/components/admin/orders/orders-table-view";
import { getOrders } from "@/lib/orders/queries";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export const metadata: Metadata = { title: "Orders | Admin" };

export default async function AdminOrdersPage() {
  const [me, orders] = await Promise.all([requireAdmin(), getOrders()]);
  return <OrdersTableView orders={orders} canDelete={can(me.role, "records.delete")} />;
}
