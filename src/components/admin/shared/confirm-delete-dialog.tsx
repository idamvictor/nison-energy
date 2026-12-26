"use client";

import { useId, useState, useTransition } from "react";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DeleteRecordsResult } from "@/lib/admin/delete-actions";

const CONFIRM_WORD = "delete";

/**
 * Permanent-delete warning: the red button only unlocks once "delete" is
 * typed. `onConfirm` runs the server action; the dialog shows its error or
 * closes and calls `onDeleted`.
 */
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
  onDeleted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** e.g. "Delete 3 orders?" */
  title: string;
  description?: React.ReactNode;
  onConfirm: () => Promise<DeleteRecordsResult>;
  onDeleted?: (deleted: number) => void;
}) {
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const unlocked = typed.trim().toLowerCase() === CONFIRM_WORD;

  function change(next: boolean) {
    if (pending) return;
    if (!next) {
      setTyped("");
      setError(null);
    }
    onOpenChange(next);
  }

  function confirm() {
    if (!unlocked) return;
    setError(null);
    startTransition(async () => {
      const result = await onConfirm();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTyped("");
      onOpenChange(false);
      onDeleted?.(result.deleted);
    });
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TriangleAlert className="size-5 text-destructive" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {description ?? "This permanently deletes them from the database. It can't be undone."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            confirm();
          }}
        >
          <label htmlFor={inputId} className="text-sm text-foreground">
            Type <strong className="font-semibold">{CONFIRM_WORD}</strong> to confirm
          </label>
          <Input
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder={CONFIRM_WORD}
          />
        </form>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={pending} />}>Cancel</DialogClose>
          <Button variant="destructive" disabled={!unlocked || pending} onClick={confirm}>
            {pending ? "Deleting…" : "Delete permanently"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
