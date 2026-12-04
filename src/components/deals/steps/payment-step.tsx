"use client";

import { CreditCard, Lock, Pencil, Wallet } from "lucide-react";

import { KlarnaPill } from "@/components/deals/klarna-plans-dialog";
import { HOME_LABELS, type HomeAnswers } from "@/components/deals/steps/home-step";
import type { DealDetails } from "@/components/deals/steps/details-step";
import { gbp, instalment, type Deal, type DealVariant } from "@/lib/deals/current";
import { cn } from "@/lib/utils";

export type PayMethod = "card" | "klarna" | "paypal";

const METHODS: { key: PayMethod; title: string; hint: string; icon: React.ReactNode }[] = [
  { key: "card", title: "Card, Apple Pay or Google Pay", hint: "Pay in full today", icon: <CreditCard className="size-5" /> },
  { key: "klarna", title: "Pay in 3 with Klarna", hint: "Interest-free, split over 60 days", icon: <KlarnaPill /> },
  { key: "paypal", title: "PayPal", hint: "Pay now or Pay in 3", icon: <Wallet className="size-5" /> },
];

/** Step 04 — review everything, pick how to pay, place the order (UI only for now). */
export function PaymentStep({
  deal,
  variant,
  home,
  details,
  method,
  onMethod,
  terms,
  onTerms,
  termsError,
  onEdit,
}: {
  deal: Deal;
  variant: DealVariant;
  home: HomeAnswers;
  details: DealDetails;
  method: PayMethod | null;
  onMethod: (m: PayMethod) => void;
  terms: boolean;
  onTerms: (v: boolean) => void;
  termsError: boolean;
  onEdit: (step: number) => void;
}) {
  const each = gbp(instalment(deal.price), true);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-[-0.025em] text-foreground sm:text-[30px]">
          Review &amp; pay
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">Check everything looks right, then choose how you&apos;d like to pay.</p>
      </div>

      <div className="grid gap-px border border-[var(--deal-line)] bg-[var(--deal-line)] sm:grid-cols-3">
        <ReviewBlock title="Charger" onEdit={() => onEdit(0)}>
          {variant.name}
          <br />
          <span className="font-mono text-xs text-muted-foreground">SKU {variant.sku}</span>
        </ReviewBlock>
        <ReviewBlock title="Your home" onEdit={() => onEdit(1)}>
          {[
            home.owner && HOME_LABELS.owner[home.owner],
            home.property && HOME_LABELS.property[home.property],
            home.parking && HOME_LABELS.parking[home.parking],
            home.distance && HOME_LABELS.distance[home.distance],
          ]
            .filter(Boolean)
            .join(" · ")}
        </ReviewBlock>
        <ReviewBlock title="Details" onEdit={() => onEdit(2)}>
          {details.name}
          <br />
          <span className="text-muted-foreground">
            {details.address}, {details.city} {details.postcode.toUpperCase()}
          </span>
        </ReviewBlock>
      </div>

      <fieldset>
        <legend className="mb-3 text-[15px] font-semibold text-foreground">How would you like to pay?</legend>
        <div role="radiogroup" aria-label="Payment method" className="grid gap-2.5">
          {METHODS.map((m) => {
            const active = method === m.key;
            return (
              <button
                key={m.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onMethod(m.key)}
                className={cn(
                  "deal-press flex min-h-16 items-center gap-3.5 bg-white px-4 py-3 text-left ring-inset transition-[box-shadow] duration-300",
                  active ? "deal-choice-active ring-2 ring-accent" : "ring-1 ring-[var(--deal-line-strong)] hover:ring-foreground/40",
                )}
              >
                <span className={cn("grid h-9 min-w-9 shrink-0 place-items-center px-1 transition-colors", active ? "bg-accent/12 text-accent-strong" : "bg-[var(--deal-wash)] text-foreground")}>
                  {m.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-foreground">{m.title}</span>
                  <span className="block text-[13px] text-muted-foreground">{m.hint}</span>
                </span>
                <span className={cn("size-5 shrink-0 ring-inset transition-all", active ? "bg-accent ring-4 ring-white outline-2 outline-accent" : "ring-1 ring-[var(--deal-line-strong)]")} />
              </button>
            );
          })}
        </div>
        {method === "klarna" && (
          <div className="deal-reveal mt-3 grid grid-cols-3 gap-px bg-[var(--deal-line)]">
            {["Today", "In 30 days", "In 60 days"].map((when) => (
              <div key={when} className="bg-[var(--deal-wash)] px-3 py-2.5 text-center">
                <span className="block text-xs text-muted-foreground">{when}</span>
                <strong className="deal-num text-sm text-foreground">{each}</strong>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <label className={cn("flex items-start gap-3 text-[13.5px] leading-snug text-foreground/85", termsError && "text-destructive")}>
        <input
          type="checkbox"
          checked={terms}
          onChange={(e) => onTerms(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-[var(--foreground)]"
        />
        <span>
          I agree to the{" "}
          <a href="/terms-of-sale" target="_blank" className="font-semibold underline underline-offset-2">
            Terms and Conditions of Sale
          </a>{" "}
          and understand any extra work is confirmed after my survey, before I pay anything more.
        </span>
      </label>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Lock className="size-3.5" /> Payments are processed securely. You won&apos;t be charged until you confirm.
      </p>
    </div>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="bg-white p-4 text-[13.5px] leading-snug text-foreground">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">{title}</span>
        <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 text-xs font-semibold text-primary-ink hover:underline">
          <Pencil className="size-3" /> Edit
        </button>
      </div>
      {children}
    </div>
  );
}
