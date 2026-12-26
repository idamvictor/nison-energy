"use client";

import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/admin/shared/status-badge";
import type { AdminLead } from "@/lib/leads/types";
import { DEAL_AREA } from "@/lib/deals/current";
import { SelectCheckbox, type RowSelection } from "@/components/admin/shared/bulk-delete";
import { UnseenDot } from "@/components/admin/shared/stat-strip";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function LeadTable({
  leads,
  selection,
}: {
  leads: AdminLead[];
  /** Tick boxes for bulk delete (Super admin, leads page only). */
  selection?: RowSelection;
}) {
  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border py-16 text-center">
        <p className="text-sm font-medium text-foreground">No leads found</p>
        <p className="text-sm text-muted-foreground">
          Try a different search or status filter.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40">
            {selection && (
              <TableHead className="w-10">
                <SelectCheckbox
                  label="Select all leads"
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                />
              </TableHead>
            )}
            <TableHead>Name</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Enquiry</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => (
            <TableRow key={lead.id} className="cursor-default" data-state={selection?.isSelected(lead.id) ? "selected" : undefined}>
              {selection && (
                <TableCell>
                  <SelectCheckbox
                    label={`Select ${lead.firstName} ${lead.lastName}`}
                    checked={selection.isSelected(lead.id)}
                    onChange={() => selection.toggle(lead.id)}
                  />
                </TableCell>
              )}
              <TableCell>
                {lead.seen === false && <UnseenDot />}
                <Link
                  href={`/admin/leads/${lead.id}`}
                  className={`text-foreground hover:text-primary hover:underline ${lead.seen === false ? "font-bold" : "font-medium"}`}
                >
                  {lead.firstName} {lead.lastName}
                </Link>
                {lead.companyName && (
                  <p className="text-xs text-muted-foreground">
                    {lead.companyName}
                  </p>
                )}
              </TableCell>
              <TableCell>
                <p className="text-foreground">{lead.email}</p>
                <p className="text-xs text-muted-foreground">{lead.phone}</p>
              </TableCell>
              <TableCell>
                <p className="text-foreground">{lead.reasonForEnquiry}</p>
                {lead.areaOfEnquiry === DEAL_AREA ? (
                  <span className="mt-0.5 inline-flex items-center rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-semibold text-accent-strong">
                    Deal of the Month
                  </span>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {lead.areaOfEnquiry}
                  </p>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatDate(lead.submittedAt)}
              </TableCell>
              <TableCell>
                <StatusBadge status={lead.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
