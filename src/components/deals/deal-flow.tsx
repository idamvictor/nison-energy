"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Lock, LoaderCircle } from "lucide-react";

import { StepIndicator } from "@/components/deals/step-indicator";
import { OrderSummary } from "@/components/deals/order-summary";
import { KlarnaPlansDialog } from "@/components/deals/klarna-plans-dialog";
import { ChargerStep } from "@/components/deals/steps/charger-step";
import { HomeStep } from "@/components/deals/steps/home-step";
import { DetailsStep, EMPTY_DETAILS, validateDetails, type DealDetails, type DetailErrors } from "@/components/deals/steps/details-step";
import { saveDealLead } from "@/lib/deals/actions";
import { homeComplete, type HomeAnswers } from "@/lib/deals/home";
import { KlarnaPill } from "@/components/deals/klarna-plans-dialog";
import { STEPS, gbp, instalment, type Deal, type DealOffer, type DealVariantKey, dealPrice } from "@/lib/deals/current";
import { useCart } from "@/lib/cart/store";
import { useCheckoutForm } from "@/lib/checkout/form-store";

/** The lead saved this visit — going back and continuing again updates it. */
const LEAD_KEY = "ocunio-deal-lead";
const readLeadId = () => {
  try {
    return sessionStorage.getItem(LEAD_KEY) ?? undefined;
  } catch {
    return undefined;
  }
};

/**
 * Deal of the Month: 01 Charger · 02 Details · 03 Your home · 04 Payment.
 * Finishing Details saves the visitor as a lead (so drop-offs are followed
 * up); finishing Your home updates that lead, puts the chosen charger +
 * standard installation in the cart, pre-fills the checkout with their details
 * and opens our real /checkout (step 04).
 */
export function DealFlow({ deal, offer }: { deal: Deal; offer: DealOffer }) {
  const router = useRouter();
  const available = deal.variants.filter((v) => offer[v.key]);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [variantKey, setVariantKey] = useState<DealVariantKey>(available[0]?.key ?? "teth");
  const [home, setHome] = useState<HomeAnswers>({});
  const [details, setDetails] = useState<DealDetails>(EMPTY_DETAILS);
  const [detailErrors, setDetailErrors] = useState<DetailErrors>({});
  const [website, setWebsite] = useState("");
  const [plansOpen, setPlansOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  if (available.length === 0) return <DealEnded />;

  const variant = available.find((v) => v.key === variantKey) ?? available[0];
  const price = offer[variant.key]!;

  const go = (to: number) => {
    setDirection(to > step ? "forward" : "back");
    setStep(to);
    setFormError(null);
    requestAnimationFrame(() => {
      const top = panelRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 80 || top > window.innerHeight * 0.4) {
        panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };

  /** Save (or update) the lead for this visit; false when it failed (errors shown). */
  async function saveLead(stage: "details" | "checkout"): Promise<boolean> {
    setSaving(true);
    setFormError(null);
    const result = await saveDealLead({ ...details, variant: variant.key, home, stage, website, leadId: readLeadId() }).catch(() => null);
    if (!result || !result.ok) {
      setSaving(false);
      if (result?.errors) {
        setDetailErrors(result.errors as DetailErrors);
        if (stage === "checkout") go(1);
      }
      setFormError(result?.message ?? (result ? "Please check the highlighted fields." : "Something went wrong — please try again."));
      return false;
    }
    try {
      if (result.leadId) sessionStorage.setItem(LEAD_KEY, result.leadId);
    } catch {}
    return true;
  }

  /** 02 Details → save the lead → 03 Your home. */
  async function submitDetails() {
    const errors = validateDetails(details);
    setDetailErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await saveLead("details"))) return;
    setSaving(false);
    go(2);
  }

  /** 03 Your home → update the lead → cart + pre-filled checkout → /checkout. */
  async function toCheckout() {
    if (!(await saveLead("checkout"))) return;

    // One deal line, quantity 1 (the other variant swapped out); anything else in the basket stays.
    const cart = useCart.getState();
    for (const v of available) cart.removeItem(offer[v.key]!.productId);
    cart.addItem(
      { id: price.productId, category: "residential", name: price.name, brand: price.brand, image: price.image, price: price.total },
      1,
      { installation: "standard", installFee: price.installFee, ...(price.cableLength ? { cableLength: price.cableLength } : {}) },
    );
    cart.closeCart();

    // Pre-fill the checkout form (still fully editable there).
    useCheckoutForm.getState().set({
      firstName: details.firstName.trim(),
      lastName: details.lastName.trim(),
      email: details.email.trim(),
      phone: details.phone.trim(),
    });

    setDirection("forward");
    setStep(3); // fills the line to 04 Payment while the checkout loads
    router.push("/checkout");
  }

  const canContinue = step === 2 ? homeComplete(home) : true;
  const next = () => (step === 2 ? void toCheckout() : step === 1 ? void submitDetails() : go(step + 1));
  const total = dealPrice(price.total);
  const ctaLabel = step === 2 ? `Proceed to secure payment · ${total}` : `Proceed · ${total}`;

  return (
    <div className="deal-flow min-h-screen bg-[var(--deal-page)] pb-28 lg:pb-16">
      {/* Solid ink band, angled slice at the bottom. No gradients. */}
      <section className="bg-ink text-white [clip-path:polygon(0_0,100%_0,100%_calc(100%-40px),0_100%)] lg:[clip-path:polygon(0_0,100%_0,100%_calc(100%-96px),0_100%)]">
        <div className="mx-auto max-w-[1400px] px-4 pt-6 pb-24 sm:px-6 sm:pt-8 lg:px-8 lg:pb-40">
          {/* Label row */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 font-mono text-[11px] tracking-[0.12em] uppercase">
            <span className="flex items-center gap-2.5 text-[13px] text-white sm:text-sm">
              <span aria-hidden className="size-2.5 bg-accent" />
              Deal of the Month · {deal.badge}
            </span>
            <span className="hidden text-white/55 sm:inline">
              Fully installed · Free {gbp(deal.gift.worth)} cable bag
            </span>
          </div>

          {/* Headline + live price */}
          <div className="mt-8 flex flex-col gap-6 lg:mt-12 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="deal-reveal text-xs font-bold tracking-[0.12em] text-accent uppercase">{deal.eyebrow}</p>
              <h1
                className="deal-reveal mt-3 font-heading text-[34px] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-5xl lg:text-[64px]"
                style={{ animationDelay: "60ms" }}
              >
                {deal.title}
              </h1>
              <p className="deal-reveal mt-4 text-[15px] text-white/65 sm:text-lg" style={{ animationDelay: "120ms" }}>
                {deal.tagline}
              </p>
            </div>
            {/* Price tag */}
            <div className="deal-reveal relative shrink-0 border border-white/25 p-5 pl-6 sm:min-w-[300px]" style={{ animationDelay: "180ms" }}>
              <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
              <p className="font-mono text-[11px] tracking-[0.12em] text-white/55 uppercase">Deal price</p>
              <p className="deal-num mt-1.5 font-heading text-[44px] leading-none font-bold tracking-[-0.03em] text-accent sm:text-[56px]">
                {total}
              </p>
              <p className="mt-2 font-mono text-[12px] font-bold tracking-[0.1em] text-white uppercase">Inc VAT · fully installed</p>
              <p className="mt-3 border-t border-white/15 pt-3 text-[13px] text-white/75">
                or 3 × <span className="deal-num font-semibold text-white">{gbp(instalment(price.total), true)}</span> with <KlarnaPill />
              </p>
            </div>
          </div>

          <div className="mt-10 lg:mt-14">
            <StepIndicator steps={STEPS} current={step} onGo={(i) => i < step && i < 3 && go(i)} tone="dark" />
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-12 max-w-[1400px] px-4 sm:px-6 lg:-mt-24 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-10">
          <div ref={panelRef} className="min-w-0 scroll-mt-24">
            <div key={Math.min(step, 2)} data-direction={direction} className="deal-step-enter">
              <div className={step === 0 ? "" : "border border-[var(--deal-line)] bg-white"}>
                {step > 0 && (
                  <div className="flex items-center justify-between border-b border-[var(--deal-line)] px-5 py-3 font-mono text-[11px] tracking-[0.12em] uppercase sm:px-8">
                    <span className="text-foreground">
                      <span className="text-primary-ink">{String(Math.min(step, 2) + 1).padStart(2, "0")}</span> / {STEPS[Math.min(step, 2)]}
                    </span>
                    <span className="text-muted-foreground">Step {Math.min(step, 2) + 1} of {STEPS.length}</span>
                  </div>
                )}
                <div className={step === 0 ? "" : "p-5 sm:p-8"}>
                {step === 0 && (
                  <ChargerStep deal={deal} offer={offer} variant={variant.key} onVariant={setVariantKey} onSeePlans={() => setPlansOpen(true)} />
                )}
                {step >= 2 && <HomeStep value={home} onChange={setHome} />}
                {step === 1 && (
                  <DetailsStep
                    value={details}
                    onChange={(d) => {
                      setDetails(d);
                      if (Object.keys(detailErrors).length) setDetailErrors(validateDetails(d));
                    }}
                    errors={detailErrors}
                    website={website}
                    onWebsite={setWebsite}
                  />
                )}
                </div>
              </div>
            </div>

            {/* Back / Continue */}
            <div className="mt-5 flex items-center gap-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => go(Math.min(step, 2) - 1)}
                  disabled={saving}
                  className="deal-press inline-flex h-13 items-center gap-2 bg-white px-5 text-[15px] font-semibold text-foreground ring-1 ring-[var(--deal-line-strong)] ring-inset transition-colors hover:ring-foreground disabled:opacity-50"
                >
                  <ArrowLeft className="size-4" /> Back
                </button>
              )}
              <button
                type="button"
                onClick={next}
                disabled={!canContinue || saving}
                className="deal-press deal-shine group inline-flex h-13 flex-1 items-center justify-center gap-2 bg-accent px-6 text-base font-bold text-accent-foreground transition-[background-color,opacity] hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? (
                  <>
                    <LoaderCircle className="size-5 animate-spin" /> {step === 1 ? "Saving your details…" : "Taking you to secure checkout…"}
                  </>
                ) : (
                  <>
                    {step === 2 && <Lock className="size-4" />}
                    <span className="deal-num">{ctaLabel}</span>
                    <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>
            {step === 2 && !canContinue && (
              <p className="mt-2 text-xs text-muted-foreground">
                Answer each question to proceed.
              </p>
            )}
            {step === 1 && !formError && (
              <p className="mt-2 text-xs text-muted-foreground">Next, a few quick questions about your home.</p>
            )}
            {step === 2 && canContinue && !formError && (
              <p className="mt-2 text-xs text-muted-foreground">
                Next, add your installation address and pay securely by card, Apple Pay, Google Pay, Klarna or PayPal.
              </p>
            )}
            {formError && (
              <p role="alert" className="deal-reveal mt-2 text-sm font-medium text-destructive">
                {formError}
              </p>
            )}
          </div>

          <OrderSummary deal={deal} variant={variant} price={price.total} />
        </div>
      </div>

      <KlarnaPlansDialog open={plansOpen} onOpenChange={setPlansOpen} price={price.total} onContinue={() => setPlansOpen(false)} />
    </div>
  );
}

/** Both deal products are inactive / missing — the deal has ended. */
function DealEnded() {
  return (
    <div className="deal-flow bg-[var(--deal-page)] px-4 py-20">
      <div className="mx-auto max-w-xl border border-[var(--deal-line)] bg-white p-8 text-center">
        <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Deal of the Month</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold tracking-[-0.02em] text-foreground">This deal has ended</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">Our next deal is on its way. In the meantime, browse our home chargers.</p>
        <Link
          href="/home-charging"
          className="deal-press mt-6 inline-flex h-12 items-center gap-2 bg-accent px-6 font-bold text-accent-foreground hover:bg-accent-strong"
        >
          Browse home chargers <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
