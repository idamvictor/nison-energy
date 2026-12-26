import { LeadsTableView } from "@/components/admin/leads/leads-table-view";
import { getLeads } from "@/lib/leads/queries";
import { requireAdmin } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

export default async function AdminLeadsPage() {
  const [me, leads] = await Promise.all([requireAdmin(), getLeads()]);
  return <LeadsTableView leads={leads} canDelete={can(me.role, "records.delete")} />;
}
