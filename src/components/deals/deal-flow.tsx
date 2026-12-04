"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarCheck, Gift, LoaderCircle, Mail, Sparkles } from "lucide-react";

import { StepIndicator } from "@/components/deals/step-indicator";
import { OrderSummary } from "@/components/deals/order-summary";
import { KlarnaPlansDialog } from "@/components/deals/klarna-plans-dialog";
import { ChargerStep } from "@/components/deals/steps/charger-step";
import { HomeStep, homeComplete, type HomeAnswers } from "@/components/deals/steps/home-step";
import { DetailsStep, EMPTY_DETAILS, validateDetails, type DealDetails } from "@/components/deals/steps/details-step";
import { PaymentStep, type PayMethod } from "@/components/deals/steps/payment-step";
import { STEPS, gbp, type Deal, type DealVariantKey } from "@/lib/deals/current";
import { cn } from "@/lib/utils";

/**
 * Deal of the Month flow: 01 Charger · 02 Your home · 03 Details · 04 Payment.
 * UI only for now — "Place order" shows the confirmation without sending anything.
 */
export function DealFlow({ deal }: { deal: Deal }) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [variantKey, setVariantKey] = useState<DealVariantKey>("teth");
  const [home, setHome] = useState<HomeAnswers>({});
  const [details, setDetails] = useState<DealDetails>(EMPTY_DETAILS);
  const [detailErrors, setDetailErrors] = useState<ReturnType<typeof validateDetails>>({});
  const [method, setMethod] = useState<PayMethod | null>(null);
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const variant = deal.variants.find((v) => v.key === variantKey) ?? deal.variants[0];

  const go = (to: number) => {
    setDirection(to > step ? "forward" : "back");
    setStep(to);
    requestAnimationFrame(() => {
      const top = panelRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 80 || top > window.innerHeight * 0.4) {
        panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };

  const canContinue =
    step === 0 ? true : step === 1 ? homeComplete(home) && home.parking !== "none" : step === 2 ? true : Boolean(method);

  const next = () => {
    if (step === 2) {
      const errors = validateDetails(details);
      setDetailErrors(errors);
      if (Object.keys(errors).length) return;
    }
    if (step === 3) {
      if (!terms) return setTermsError(true);
      setPlacing(true);
      window.setTimeout(() => {
        setPlacing(false);
        setDone(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 1100);
      return;
    }
    go(step + 1);
  };

  const ctaLabel = step === 3 ? `Place order · ${gbp(deal.price)}` : `Continue · ${gbp(deal.price)}`;

  return (
    <div className="deal-flow min-h-screen bg-[var(--deal-page)] pb-28 lg:pb-16">
      {/* Top strip */}
      <div className="deal-shine bg-foreground text-background">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3 px-4 py-2.5 text-[13px] sm:px-6 lg:px-8">
          <span className="grid size-7 shrink-0 place-items-center bg-accent text-accent-foreground">
            <Sparkles className="size-3.5" />
          </span>
          <span className="deal-shimmer truncate font-semibold">
            {deal.badge} · {gbp(deal.price)} fully installed · Free {deal.gift.name.toLowerCase()}
          </span>
          <span className="ml-auto hidden shrink-0 font-mono text-[11px] tracking-[0.1em] text-background/60 uppercase sm:inline">
            Deal of the Month
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[1120px] px-4 pt-7 sm:px-6 sm:pt-10 lg:px-8">
        {done ? (
          <Confirmation deal={deal} variantName={variant.name} sku={variant.sku} email={details.email} />
        ) : (
          <>
            <StepIndicator steps={STEPS} current={step} onGo={go} />

            <div className="mt-7 grid gap-6 sm:mt-9 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
              <div ref={panelRef} className="min-w-0 scroll-mt-24">
                <div key={step} data-direction={direction} className="deal-step-enter">
                  <div className={cn(step === 0 ? "" : "border border-[var(--deal-line)] bg-white p-5 sm:p-8")}>
                    {step === 0 && (
                      <ChargerStep deal={deal} variant={variantKey} onVariant={setVariantKey} onSeePlans={() => setPlansOpen(true)} />
                    )}
                    {step === 1 && <HomeStep value={home} onChange={setHome} />}
                    {step === 2 && (
                      <DetailsStep
                        value={details}
                        onChange={(d) => {
                          setDetails(d);
                          if (Object.keys(detailErrors).length) setDetailErrors(validateDetails(d));
                        }}
                        errors={detailErrors}
                      />
                    )}
                    {step === 3 && (
                      <PaymentStep
                        deal={deal}
                        variant={variant}
                        home={home}
                        details={details}
                        method={method}
                        onMethod={setMethod}
                        terms={terms}
                        onTerms={(v) => {
                          setTerms(v);
                          if (v) setTermsError(false);
                        }}
                        termsError={termsError}
                        onEdit={go}
                      />
                    )}
                  </div>
                </div>

                {/* Back / Continue */}
                <div className="mt-5 flex items-center gap-3">
                  {step > 0 && (
                    <button
                      type="button"
                      onClick={() => go(step - 1)}
                      className="deal-press inline-flex h-13 items-center gap-2 bg-white px-5 text-[15px] font-semibold text-foreground ring-1 ring-inset ring-[var(--deal-line-strong)] transition-colors hover:ring-foreground"
                    >
                      <ArrowLeft className="size-4" /> Back
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={next}
                    disabled={!canContinue || placing}
                    className="deal-press deal-shine group inline-flex h-13 flex-1 items-center justify-center gap-2 bg-accent px-6 text-base font-bold text-accent-foreground transition-[background-color,opacity] hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {placing ? (
                      <>
                        <LoaderCircle className="size-5 animate-spin" /> Placing your order…
                      </>
                    ) : (
                      <>
                        <span className="deal-num">{ctaLabel}</span>
                        <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </div>
                {step === 1 && !canContinue && (
                  <p className="mt-2 text-xs text-muted-foreground">Answer each question to continue.</p>
                )}
                {step === 3 && !method && <p className="mt-2 text-xs text-muted-foreground">Choose how you&apos;d like to pay.</p>}
                {step === 3 && termsError && (
                  <p role="alert" className="deal-reveal mt-2 text-xs font-medium text-destructive">
                    Please accept the terms to place your order.
                  </p>
                )}
              </div>

              <OrderSummary deal={deal} variant={variant} />
            </div>
          </>
        )}
      </div>

      <KlarnaPlansDialog open={plansOpen} onOpenChange={setPlansOpen} price={deal.price} onContinue={() => setPlansOpen(false)} />
    </div>
  );
}

// Deterministic confetti: 18 squares fanned around the tick.
const BURST = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 70 + (i % 3) * 26;
  return {
    dx: `${Math.round(Math.cos(angle) * dist)}px`,
    dy: `${Math.round(Math.sin(angle) * dist)}px`,
    dr: `${(i % 2 ? 1 : -1) * (90 + i * 20)}deg`,
    color: i % 3 === 0 ? "var(--accent)" : i % 3 === 1 ? "var(--primary)" : "var(--foreground)",
    size: 6 + (i % 3) * 2,
  };
});

function Confirmation({ deal, variantName, sku, email }: { deal: Deal; variantName: string; sku: string; email: string }) {
  const steps = [
    { icon: Mail, title: "Check your inbox", body: `Your confirmation is on its way to ${email || "your email"}.` },
    { icon: CalendarCheck, title: "Virtual survey link", body: "We'll send you a virtual survey link so we can confirm a standard install." },
    { icon: Gift, title: "Charger + free bag", body: `Your charger and ${deal.gift.name.toLowerCase()} arrive before installation day.` },
  ];
  return (
    <div className="deal-step-enter mx-auto max-w-[720px] border border-[var(--deal-line)] bg-white p-6 text-center sm:p-10">
      <div className="relative mx-auto grid size-20 place-items-center">
        <span aria-hidden className="deal-burst pointer-events-none absolute inset-0 grid place-items-center">
          {BURST.map((b, i) => (
            <span
              key={i}
              className="absolute"
              style={
                {
                  width: b.size,
                  height: b.size,
                  background: b.color,
                  ["--dx" as string]: b.dx,
                  ["--dy" as string]: b.dy,
                  ["--dr" as string]: b.dr,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
        <span className="deal-pop grid size-20 place-items-center bg-success text-white">
          <svg viewBox="0 0 24 24" className="deal-check-draw size-10" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="square">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </div>
      <p className="mt-6 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Order received</p>
      <h1 className="mt-2 font-heading text-[28px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
        You&apos;re all set
      </h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">
        VCHRGD Seven {variantName} <span className="font-mono text-xs">({sku})</span>, fully installed for{" "}
        <strong className="text-foreground">{gbp(deal.price)}</strong>, plus your free {deal.gift.name.toLowerCase()}.
      </p>
      <ol className="mt-8 grid gap-px bg-[var(--deal-line)] text-left sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="deal-reveal bg-[var(--deal-wash)] p-4" style={{ animationDelay: `${400 + i * 120}ms` }}>
            <Icon className="size-5 text-primary-ink" />
            <strong className="mt-2 block text-sm text-foreground">{title}</strong>
            <span className="text-[13px] leading-snug text-muted-foreground">{body}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
