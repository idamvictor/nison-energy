"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/admin/shared/confirm-delete-dialog";
import {
  deleteLeads,
  deleteOrders,
  deleteQuotes,
  deleteSurveys,
  type DeleteRecordsResult,
} from "@/lib/admin/delete-actions";

export type DeletableKind = "order" | "lead" | "survey" | "quote";

export const DELETE_ACTIONS: Record<DeletableKind, (ids: string[]) => Promise<DeleteRecordsResult>> = {
  order: deleteOrders,
  lead: deleteLeads,
  survey: deleteSurveys,
  quote: deleteQuotes,
};

export const KIND_LABELS: Record<DeletableKind, { one: string; many: string; list: string; extra?: string }> = {
  order: { one: "order", many: "orders", list: "/admin/orders", extra: "Stripe payments are not affected." },
  lead: { one: "lead", many: "leads", list: "/admin/leads" },
  survey: { one: "survey", many: "surveys", list: "/admin/surveys", extra: "Its photos are deleted too." },
  quote: { one: "quote", many: "quotes", list: "/admin/quotes", extra: "The PDF is removed from the customer's account." },
};

/** "Delete…" on a record's admin page (Super admin only — the page decides). */
export function DeleteRecordButton({
  kind,
  id,
  label,
  className,
}: {
  kind: DeletableKind;
  id: string;
  /** Shown in the dialog title, e.g. the order reference or customer name. */
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const names = KIND_LABELS[kind];

  return (
    <>
      <Button type="button" variant="destructive" className={className} onClick={() => setOpen(true)}>
        <Trash2 />
        Delete {names.one}…
      </Button>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={setOpen}
        title={`Delete ${names.one} ${label}?`}
        description={
          <>
            This permanently deletes this {names.one} from the database. It can&apos;t be undone.
            {names.extra && <> {names.extra}</>}
          </>
        }
        onConfirm={() => DELETE_ACTIONS[kind]([id])}
        onDeleted={() => {
          router.push(names.list);
          router.refresh();
        }}
      />
    </>
  );
}
