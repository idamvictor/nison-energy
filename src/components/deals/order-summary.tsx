"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { BadgeCheck, ChevronUp, Gift, Headset, ShieldCheck, X } from "lucide-react";

import { KlarnaPill } from "@/components/deals/klarna-plans-dialog";
import { gbp, instalment, type Deal, type DealVariant, dealPrice } from "@/lib/deals/current";
import { useCompareBarOffset } from "@/lib/compare-bar-offset";

const TRUST = [
  { icon: BadgeCheck, label: "OZEV-approved charger" },
  { icon: ShieldCheck, label: "NICEIC & NAPIT certified installers" },
  { icon: ShieldCheck, label: "3-year charger warranty" },
  { icon: Headset, label: "UK-based support" },
];

function SummaryBody({ deal, variant, price }: { deal: Deal; variant: DealVariant; price: number }) {
  return (
    <>
      <div className="flex gap-3.5">
        <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden bg-[var(--deal-wash)]">
          {/* re-keyed so the new variant fades in */}
          <Image key={variant.key} src={variant.image} alt="" width={80} height={104} className="deal-reveal h-[86%] w-auto object-contain" />
        </div>
        <div className="min-w-0">
          <p className="text-[15px] leading-snug font-semibold text-foreground">VCHRGD Seven {variant.name}</p>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">SKU {variant.sku}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">Charger and standard installation</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 border-t border-dashed border-[var(--deal-line-strong)] pt-4 text-[13.5px]">
        <div className="flex items-baseline gap-2">
          <span className="text-muted-foreground">Charger + standard installation</span>
          <span aria-hidden className="flex-1 border-b border-dotted border-[var(--deal-line-strong)]" />
          <span className="deal-num font-semibold">{dealPrice(price)}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Gift className="size-3.5 text-accent" /> {deal.gift.name}
          </span>
          <span aria-hidden className="flex-1 border-b border-dotted border-[var(--deal-line-strong)]" />
          <span className="font-semibold text-success">FREE</span>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between border-2 border-foreground p-3">
        <div>
          <p className="text-xs text-muted-foreground">Total, inc VAT</p>
          <p key={price} className="deal-num deal-value-change font-heading text-[34px] leading-none font-bold tracking-[-0.03em] text-foreground">
            {dealPrice(price)}
          </p>
        </div>
        <p className="text-right text-xs leading-snug text-muted-foreground">
          or 3 × <strong className="deal-num text-foreground">{gbp(instalment(price), true)}</strong>
          <br />
          with <KlarnaPill />
        </p>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-px bg-[var(--deal-line)] ring-1 ring-[var(--deal-line)]">
        {TRUST.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-start gap-1.5 bg-white p-2.5 text-[12px] leading-snug text-foreground/80">
            <Icon className="size-4 shrink-0 text-success" />
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Sticky summary column on desktop; a bottom bar + slide-up sheet on phones. */
export function OrderSummary({ deal, variant, price }: { deal: Deal; variant: DealVariant; price: number }) {
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  // Lift the WhatsApp button above the phone bottom bar (same as the compare bar).
  useCompareBarOffset(barRef, true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <aside className="hidden lg:sticky lg:top-24 lg:block">
        <div className="border border-[var(--deal-line)] bg-white">
          <p className="flex items-center justify-between bg-ink px-5 py-3 font-mono text-[11px] tracking-[0.12em] text-white uppercase">
            Your order <span className="text-accent">{deal.badge}</span>
          </p>
          <div className="p-5">
            <SummaryBody deal={deal} variant={variant} price={price} />
          </div>
        </div>
      </aside>

      {/* Phones: bottom bar */}
      <div ref={barRef} className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--deal-line)] bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center justify-between gap-3 text-left">
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-foreground">VCHRGD Seven {variant.name}</span>
            <span className="deal-num font-heading text-xl font-bold text-foreground">{dealPrice(price)}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary-ink">
            View summary <ChevronUp className="size-4" />
          </span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Order summary">
          <button type="button" aria-label="Close summary" onClick={() => setOpen(false)} className="deal-backdrop absolute inset-0 bg-black/45" />
          <div className="deal-sheet absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">Order summary</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-9 place-items-center bg-[var(--deal-wash)]">
                <X className="size-4" />
              </button>
            </div>
            <SummaryBody deal={deal} variant={variant} price={price} />
          </div>
        </div>
      )}
    </>
  );
}
