"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { gbp, instalment, dealPrice } from "@/lib/deals/current";

export function KlarnaPill({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block bg-[#FFB3C7] px-1.5 py-0.5 text-xs font-extrabold text-[#17120F] ${className}`}>
      Klarna
    </span>
  );
}

/** "Pay in 3 interest-free instalments" breakdown. */
export function KlarnaPlansDialog({
  open,
  onOpenChange,
  price,
  onContinue,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  price: number;
  onContinue: () => void;
}) {
  const each = gbp(instalment(price), true);
  const rows = ["Today", "In 30 days", "In 60 days"];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="deal-flow gap-0 rounded-none p-6 sm:max-w-md">
        <KlarnaPill className="w-fit px-3 py-1 text-base" />
        <DialogTitle className="mt-4 font-heading text-2xl font-semibold tracking-[-0.02em] text-foreground">
          Pay in 3 interest-free instalments
        </DialogTitle>
        <DialogDescription className="sr-only">Klarna payment plan for {dealPrice(price)}</DialogDescription>
        <ol className="mt-4 flex flex-col gap-2">
          {rows.map((label, i) => (
            <li
              key={label}
              className="deal-reveal flex items-center justify-between bg-[var(--deal-wash)] px-3.5 py-3 text-sm"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="flex items-center gap-2.5">
                <span className="deal-num grid size-6 place-items-center bg-foreground font-mono text-[11px] text-background">
                  {i + 1}
                </span>
                {label}
              </span>
              <strong className="deal-num">{each}</strong>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-muted-foreground">18+, T&amp;Cs apply. Credit subject to status.</p>
        <button
          type="button"
          onClick={onContinue}
          className="deal-press mt-4 h-12 bg-foreground text-[15px] font-semibold text-background transition-colors hover:bg-foreground/85"
        >
          Continue to booking
        </button>
      </DialogContent>
    </Dialog>
  );
}
