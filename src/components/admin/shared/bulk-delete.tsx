"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/admin/shared/confirm-delete-dialog";
import { DELETE_ACTIONS, KIND_LABELS, type DeletableKind } from "@/components/admin/shared/delete-record-button";
import { cn } from "@/lib/utils";

/**
 * Tick-box selection for an admin list. Only ids still in `visibleIds` count,
 * so filtering the list never deletes rows you can't see.
 */
export function useRowSelection(visibleIds: string[]) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const selected = visibleIds.filter((id) => picked.has(id));
  const allSelected = visibleIds.length > 0 && selected.length === visibleIds.length;

  return {
    selected,
    allSelected,
    someSelected: selected.length > 0 && !allSelected,
    isSelected: (id: string) => picked.has(id),
    toggle: (id: string) =>
      setPicked((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    toggleAll: () => setPicked(allSelected ? new Set() : new Set(visibleIds)),
    clear: () => setPicked(new Set()),
  };
}

export type RowSelection = ReturnType<typeof useRowSelection>;

export function SelectCheckbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = indeterminate;
      }}
      onChange={onChange}
      onClick={(e) => e.stopPropagation()}
      className="size-4 cursor-pointer rounded border-input accent-destructive"
    />
  );
}

/** "3 selected · Delete selected" bar above a list, plus the typed confirm. */
export function BulkDeleteBar({
  kind,
  selection,
  className,
}: {
  kind: DeletableKind;
  selection: RowSelection;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const names = KIND_LABELS[kind];
  const n = selection.selected.length;
  if (n === 0 && !open) return null;
  const noun = n === 1 ? names.one : names.many;

  return (
    <>
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5",
          className,
        )}
      >
        <p className="text-sm font-medium text-foreground">
          {n} {noun} selected
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={selection.clear}>
            Clear
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={() => setOpen(true)}>
            <Trash2 />
            Delete selected ({n})
          </Button>
        </div>
      </div>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={setOpen}
        title={`Delete ${n} ${noun}?`}
        description={
          <>
            This permanently deletes the selected {noun} from the database. It can&apos;t be undone.
            {names.extra && <> {names.extra}</>}
          </>
        }
        onConfirm={() => DELETE_ACTIONS[kind](selection.selected)}
        onDeleted={() => {
          selection.clear();
          router.refresh();
        }}
      />
    </>
  );
}
