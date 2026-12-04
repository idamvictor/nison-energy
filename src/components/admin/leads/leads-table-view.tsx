"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeadTable } from "@/components/admin/shared/lead-table";
import { leadStatuses, type AdminLead, type LeadStatus } from "@/lib/leads/types";
import { DEAL_AREA } from "@/lib/deals/current";

// Values double as the trigger text.
type Source = "All sources" | "Deal of the Month" | "Other enquiries";

export function LeadsTableView({ leads }: { leads: AdminLead[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<LeadStatus | "all">("all");
  const [source, setSource] = useState<Source>("All sources");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStatus = status === "all" || lead.status === status;
      const isDeal = lead.areaOfEnquiry === DEAL_AREA;
      const matchesSource = source === "All sources" || (source === "Deal of the Month" ? isDeal : !isDeal);
      const haystack =
        `${lead.firstName} ${lead.lastName} ${lead.email} ${lead.companyName ?? ""}`.toLowerCase();
      return matchesStatus && matchesSource && (q === "" || haystack.includes(q));
    });
  }, [leads, query, status, source]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-base font-semibold text-foreground">Leads</h2>
        <p className="text-sm text-muted-foreground">
          {leads.length} {leads.length === 1 ? "enquiry" : "enquiries"} submitted through the site.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search leads…"
            className="pl-8"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
        <Select value={source} onValueChange={(value) => setSource(value as Source)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All sources" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All sources">All sources</SelectItem>
            <SelectItem value="Deal of the Month">Deal of the Month</SelectItem>
            <SelectItem value="Other enquiries">Other enquiries</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(value) => setStatus(value as LeadStatus | "all")}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {leadStatuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        </div>
      </div>

      <LeadTable leads={filtered} />
    </div>
  );
}
