import type { Metadata } from "next";

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/shared/admin-sidebar";
import { AdminTopbar } from "@/components/admin/shared/admin-topbar";
import { requireAdmin } from "@/lib/auth/session";
import { getNewLeadCount } from "@/lib/leads/queries";
import { getPendingOrderCount } from "@/lib/orders/queries";
import { getPendingQuoteCount } from "@/lib/quotes/queries";
import { getPendingPriceReviewCount } from "@/lib/pricing-review/queries";
import { can } from "@/lib/auth/permissions";
import { getSubmittedSurveyCount } from "@/lib/surveys/queries";

export const metadata: Metadata = {
  title: "Admin | Ocunio Energy",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Layouts don't re-render on client navigation, so this isn't the only gate —
  // proxy.ts covers navigations and the leads route handler guards the data.
  const me = await requireAdmin();
  const seesPrices = can(me.role, "prices.manage");

  const [newLeadCount, pendingOrderCount, pendingQuoteCount, pendingPriceReviewCount, submittedSurveyCount] = await Promise.all([
    getNewLeadCount(),
    getPendingOrderCount(),
    getPendingQuoteCount(),
    seesPrices ? getPendingPriceReviewCount() : 0,
    can(me.role, "surveys.review") ? getSubmittedSurveyCount() : 0,
  ]);

  return (
    <SidebarProvider>
      <AdminSidebar
        newLeadCount={newLeadCount}
        pendingOrderCount={pendingOrderCount}
        pendingQuoteCount={pendingQuoteCount}
        pendingPriceReviewCount={pendingPriceReviewCount}
        submittedSurveyCount={submittedSurveyCount}
        role={me.role ?? "user"}
      />
      <SidebarInset>
        <AdminTopbar />
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
