"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SurveyStatusBadge } from "@/components/admin/surveys/survey-status-badge";
import { SURVEY_STATUS_LABEL, type SurveyStatus } from "@/lib/surveys/types";
import { StatStrip, UnseenDot } from "@/components/admin/shared/stat-strip";
import { BulkDeleteBar, SelectCheckbox, useRowSelection } from "@/components/admin/shared/bulk-delete";

export type AdminSurveyRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  charger: string;
  postcode: string;
  /** Required photo kinds covered (x of required). */
  photosDone: number;
  photosRequired: number;
  photoCount: number;
  status: SurveyStatus;
  submittedAt: string | null;
  updatedAt: string;
  /** Submitted and not opened by the team yet (Admin "unseen" badges). */
  unseen: boolean;
};

const STATUSES = Object.keys(SURVEY_STATUS_LABEL) as SurveyStatus[];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function SurveysTableView({ surveys, canDelete = false }: { surveys: AdminSurveyRow[]; canDelete?: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SurveyStatus | "all">("all");
  const [unseenOnly, setUnseenOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surveys.filter((s) => {
      if (unseenOnly && !s.unseen) return false;
      if (status !== "all" && s.status !== status) return false;
      if (!q) return true;
      return `${s.name} ${s.email} ${s.phone} ${s.postcode}`.toLowerCase().includes(q);
    });
  }, [surveys, query, status, unseenOnly]);

  const selection = useRowSelection(filtered.map((s) => s.id));
  const countOf = (st: SurveyStatus) => surveys.filter((s) => s.status === st).length;
  const pickStatus = (st: SurveyStatus) => {
    setUnseenOnly(false);
    setStatus(status === st ? "all" : st);
  };

  const waiting = surveys.filter((s) => s.status === "Submitted").length;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-base font-semibold text-foreground">Virtual surveys</h2>
        <p className="text-sm text-muted-foreground">
          {surveys.length} {surveys.length === 1 ? "survey" : "surveys"}
          {waiting > 0 && ` · ${waiting} waiting for review`}
        </p>
      </div>

      <StatStrip
        cards={[
          {
            label: "Not opened yet",
            value: surveys.filter((s) => s.unseen).length,
            attention: true,
            active: unseenOnly,
            onClick: () => {
              setStatus("all");
              setUnseenOnly(!unseenOnly);
            },
          },
          { label: "Submitted", hint: "to review", value: countOf("Submitted"), attention: true, active: status === "Submitted", onClick: () => pickStatus("Submitted") },
          { label: "Needs photos", hint: "waiting on the customer", value: countOf("NeedsPhotos"), active: status === "NeedsPhotos", onClick: () => pickStatus("NeedsPhotos") },
          { label: "Drafts", hint: "started, not submitted", value: countOf("Draft"), active: status === "Draft", onClick: () => pickStatus("Draft") },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, postcode…"
            className="pl-8"
          />
        </div>
        <Select value={status} onValueChange={(v) => v && setStatus(v as SurveyStatus | "all")}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {SURVEY_STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {canDelete && <BulkDeleteBar kind="survey" selection={selection} />}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border py-16 text-center">
          <p className="text-sm font-medium text-foreground">No surveys found</p>
          <p className="text-sm text-muted-foreground">
            Customers fill these in at <span className="font-mono">/virtual-survey</span>.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                {canDelete && (
                  <TableHead className="w-10">
                    <SelectCheckbox
                      label="Select all surveys"
                      checked={selection.allSelected}
                      indeterminate={selection.someSelected}
                      onChange={selection.toggleAll}
                    />
                  </TableHead>
                )}
                <TableHead>Customer</TableHead>
                <TableHead>Charger</TableHead>
                <TableHead>Postcode</TableHead>
                <TableHead>Photos</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id} data-state={selection.isSelected(s.id) ? "selected" : undefined}>
                  {canDelete && (
                    <TableCell>
                      <SelectCheckbox
                        label={`Select survey from ${s.name}`}
                        checked={selection.isSelected(s.id)}
                        onChange={() => selection.toggle(s.id)}
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    {s.unseen && <UnseenDot />}
                    <Link
                      href={`/admin/surveys/${s.id}`}
                      className={`text-foreground hover:text-primary-ink hover:underline ${s.unseen ? "font-bold" : "font-medium"}`}
                    >
                      {s.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{s.email}</p>
                  </TableCell>
                  <TableCell className="max-w-[220px] truncate text-muted-foreground">{s.charger || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{s.postcode || "—"}</TableCell>
                  <TableCell>
                    <span
                      className={
                        s.photosDone >= s.photosRequired ? "font-medium text-success" : "text-muted-foreground"
                      }
                    >
                      {s.photosDone}/{s.photosRequired}
                    </span>
                    <span className="ml-1.5 text-xs text-muted-foreground">({s.photoCount})</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {s.submittedAt ? formatDate(s.submittedAt) : <span className="text-xs">Started {formatDate(s.updatedAt)}</span>}
                  </TableCell>
                  <TableCell>
                    <SurveyStatusBadge status={s.status} />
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
