"use client";

import Image from "next/image";
import { Check } from "lucide-react";

import { Reveal } from "@/components/shared/reveal";
import { useCountUp } from "@/components/deals/deal-ui";
import { KlarnaPill } from "@/components/deals/klarna-plans-dialog";
import { gbp, instalment, type Deal, type DealOffer, type DealVariantKey, dealPrice } from "@/lib/deals/current";
import { cn } from "@/lib/utils";

/**
 * Step 01 — the deal itself: one product stage + a stacked variant selector,
 * then the gift, a spec grid, the deal / installation split and a timeline.
 */
export function ChargerStep({
  deal,
  offer,
  variant,
  onVariant,
  onSeePlans,
}: {
  deal: Deal;
  /** Live DB prices; variants without one aren't offered. */
  offer: DealOffer;
  variant: DealVariantKey;
  onVariant: (key: DealVariantKey) => void;
  onSeePlans: () => void;
}) {
  const variants = deal.variants.filter((v) => offer[v.key]);
  const current = variants.find((v) => v.key === variant) ?? variants[0];
  const price = offer[current.key]!.total;

  return (
    <div className="flex flex-col gap-6">
      <Showcase deal={deal} offer={offer} variant={current.key} onVariant={onVariant} onSeePlans={onSeePlans} price={price} />

      <Reveal>
        <GiftTile deal={deal} />
      </Reveal>

      {/* Both chargers feature — spec sheet */}
      <Reveal>
        <section className="border border-[var(--deal-line)] bg-white">
          <SectionHead title="Both chargers feature" />
          <ul className="grid sm:grid-cols-2 xl:grid-cols-3">
            {deal.features.map((f, i) => (
              <li
                key={f}
                className="flex items-start gap-3 border-t border-[var(--deal-line)] px-5 py-3.5 text-[13.5px] leading-snug text-foreground/85 sm:border-r"
              >
                <span className="deal-num font-mono text-[11px] text-primary-ink">{String(i + 1).padStart(2, "0")}</span>
                {f}
              </li>
            ))}
            <li className="flex items-center gap-3 border-t border-[var(--deal-line)] bg-[var(--deal-wash)] px-5 py-3 sm:border-r">
              <Image src={deal.octopus.image} alt="Octopus Energy logo" width={252} height={148} className="h-7 w-auto bg-white" />
              <span className="text-xs leading-tight">
                <strong className="block text-foreground">{deal.octopus.name}</strong>
                <span className="text-muted-foreground">{deal.octopus.note}</span>
              </span>
            </li>
          </ul>
        </section>
      </Reveal>

      {/* What's the deal | Standard installation */}
      <Reveal>
        <section className="grid border border-[var(--deal-line)] bg-white md:grid-cols-[minmax(0,300px)_1fr]">
          <div className="flex flex-col gap-4 bg-ink p-5 text-white sm:p-6">
            <h2 className="font-heading text-lg font-semibold tracking-[-0.02em]">What&apos;s the deal</h2>
            <p className="deal-num font-heading text-[36px] leading-none font-bold tracking-[-0.03em] text-accent">
              {dealPrice(price)}
              <span className="mt-1.5 block text-[12px] font-bold tracking-[0.08em] text-white/70">INC VAT INSTALLED</span>
            </p>
            <ol className="flex flex-col border-t border-white/15">
              {deal.dealIncludes.map((item, i) => (
                <li key={item} className="flex items-center gap-3 border-b border-white/10 py-2.5 text-[13.5px] font-medium">
                  <span className="deal-num font-mono text-[11px] text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {item}
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
              <h3 className="font-heading text-base font-semibold text-foreground">* What&apos;s included in your Standard Installation</h3>
              <span className="bg-success/12 px-2.5 py-1 text-xs font-semibold text-success">{deal.installPill}</span>
            </div>
            <dl className="divide-y divide-[var(--deal-line)] border-y border-[var(--deal-line)]">
              {deal.installIncludes.map((item) => (
                <div key={item.title} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,220px)_1fr] sm:gap-5">
                  <dt className="flex items-start gap-2 text-[13.5px] font-semibold text-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} />
                    {item.title}
                  </dt>
                  <dd className="text-[12.5px] leading-snug text-muted-foreground">{item.body}</dd>
                </div>
              ))}
            </dl>
            <p className="pt-3 text-xs text-muted-foreground">{deal.installFootnote}</p>
          </div>
        </section>
      </Reveal>

      {/* How it works — timeline */}
      <Reveal>
        <section className="border border-[var(--deal-line)] bg-white">
          <SectionHead title="How your installation works" />
          <ol className="flex snap-x snap-mandatory gap-0 overflow-x-auto px-5 pt-2 pb-6 sm:px-6 [scrollbar-width:thin]">
            {deal.process.map((p, i) => (
              <li key={p.title} className="relative w-[200px] shrink-0 snap-start pr-5 lg:w-auto lg:flex-1">
                {i < deal.process.length - 1 && (
                  <span aria-hidden className="absolute top-4 left-8 right-0 h-px bg-[var(--deal-line-strong)]" />
                )}
                <span className="deal-num relative grid size-8 place-items-center bg-foreground font-mono text-xs text-background">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <strong className="mt-3 block text-[14px] leading-snug text-foreground">{p.title}</strong>
                <span className="mt-1 block text-[12.5px] leading-snug text-muted-foreground">{p.body}</span>
              </li>
            ))}
          </ol>
        </section>
      </Reveal>
    </div>
  );
}

function SectionHead({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4 sm:px-6">
      <span aria-hidden className="h-4 w-1 bg-accent" />
      <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground sm:text-xl">{title}</h2>
    </div>
  );
}

/** Big stage for the chosen charger + stacked selector and a single price panel. */
function Showcase({
  deal,
  offer,
  variant,
  onVariant,
  onSeePlans,
  price,
}: {
  deal: Deal;
  offer: DealOffer;
  variant: DealVariantKey;
  onVariant: (key: DealVariantKey) => void;
  onSeePlans: () => void;
  price: number;
}) {
  const [priceRef, shown] = useCountUp<HTMLDivElement>(Math.round(price));
  const variants = deal.variants.filter((v) => offer[v.key]);
  const current = variants.find((v) => v.key === variant) ?? variants[0];

  return (
    <section className="deal-reveal grid border border-[var(--deal-line)] bg-white md:grid-cols-[1.1fr_1fr]">
      {/* Stage */}
      <div className="relative min-h-[320px] overflow-hidden bg-[var(--deal-wash)] sm:min-h-[420px]">
        {/* Vertical edge tab */}
        <div className="absolute inset-y-0 left-0 z-10 flex w-9 items-center justify-center bg-accent text-accent-foreground sm:w-10">
          <span className="rotate-180 font-mono text-[11px] font-extrabold tracking-[0.2em] whitespace-nowrap uppercase [writing-mode:vertical-rl] sm:text-xs">
            {deal.badge}
          </span>
        </div>
        <div key={current.key} className="deal-reveal absolute inset-0 left-9 grid place-items-center p-6 sm:left-10">
          <Image
            src={current.image}
            alt={current.imageAlt}
            width={600}
            height={780}
            sizes="(min-width: 768px) 420px, 80vw"
            className="h-[300px] w-auto object-contain mix-blend-multiply sm:h-[380px]"
            priority
          />
        </div>
        <span className="absolute right-3 bottom-3 font-mono text-[11px] text-muted-foreground">
          SKU <strong className="text-foreground">{current.sku}</strong>
        </span>
      </div>

      {/* Selector + price */}
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Choose your charger</p>
        <div role="radiogroup" aria-label="Choose your charger" className="flex flex-col border border-[var(--deal-line)]">
          {variants.map((v, i) => {
            const selected = v.key === current.key;
            return (
              <button
                key={v.key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onVariant(v.key)}
                className={cn(
                  "deal-press flex items-center gap-3 p-3 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-ink",
                  i > 0 && "border-t border-[var(--deal-line)]",
                  selected ? "bg-secondary/40 shadow-[inset_3px_0_0_var(--accent)]" : "hover:bg-[var(--deal-wash)]",
                )}
              >
                <span className="grid size-14 shrink-0 place-items-center bg-white ring-1 ring-[var(--deal-line)] ring-inset">
                  <Image src={v.image} alt="" width={60} height={78} className="h-12 w-auto object-contain" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <strong className="text-[15px] text-foreground">{v.name}</strong>
                    <span className="bg-foreground px-1.5 py-0.5 text-[10px] font-bold tracking-[0.06em] text-background uppercase">{v.chip}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground">{v.sub}</span>
                </span>
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center ring-1 ring-inset transition-colors",
                    selected ? "bg-foreground text-background ring-foreground" : "ring-[var(--deal-line-strong)]",
                  )}
                >
                  {selected && <Check key="on" className="deal-check-in size-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single price panel */}
        <div ref={priceRef} className="flex flex-col gap-1 border-t-4 border-accent bg-[var(--deal-wash)] px-4 py-4">
          <div className="deal-num font-heading text-[52px] leading-none font-bold tracking-[-0.03em] text-foreground sm:text-[58px]">
            {dealPrice(shown)}
          </div>
          <div className="text-[13px] font-bold tracking-[0.06em] text-foreground/75 uppercase">Inc VAT · Fully installed</div>
          <div className="mt-2 text-[13px] leading-relaxed">
            3 interest-free payments of <strong className="deal-num">{gbp(instalment(price), true)}</strong> with <KlarnaPill />{" "}
            <button
              type="button"
              onClick={onSeePlans}
              className="font-bold text-foreground underline decoration-dotted underline-offset-4 hover:text-primary-ink"
            >
              See plans
            </button>
            <span className="block text-[11.5px] text-muted-foreground">18+, T&amp;Cs apply. Credit subject to status.</span>
          </div>
        </div>

        {/* Free bag line */}
        <div className="mt-auto flex items-center gap-3 border border-dashed border-[var(--deal-line-strong)] p-2.5">
          <Image src={deal.gift.image} alt="" width={46} height={58} className="h-11 w-auto object-contain" />
          <span className="text-[13px] leading-tight text-foreground">
            <span className="mr-1.5 bg-accent px-1.5 py-0.5 text-[11px] font-extrabold text-accent-foreground">FREE</span>
            {deal.gift.name} <span className="text-muted-foreground">(worth {gbp(deal.gift.worth)})</span>
          </span>
        </div>
      </div>
    </section>
  );
}

function GiftTile({ deal }: { deal: Deal }) {
  return (
    <section className="relative grid border border-[var(--deal-line)] bg-white sm:grid-cols-[220px_1fr]">
      <div className="grid place-items-center bg-[var(--deal-wash)] p-5">
        <Image
          src={deal.gift.image}
          alt="Black EV charging cable bag with lime trim"
          width={400}
          height={460}
          className="h-[150px] w-auto object-contain mix-blend-multiply"
        />
      </div>
      <div className="flex flex-col justify-center gap-1.5 p-5 pr-24 sm:p-6 sm:pr-28">
        <span className="text-xs font-extrabold tracking-[0.12em] text-primary-ink uppercase">{deal.gift.eyebrow}</span>
        <strong className="font-heading text-[24px] leading-[1.1] text-foreground sm:text-[28px]">{deal.gift.title}</strong>
        <span className="text-[15px] leading-snug text-muted-foreground">{deal.gift.body}</span>
      </div>
      <span className="absolute top-0 right-0 bg-accent px-3 py-2 text-center leading-none text-accent-foreground">
        <span className="block font-heading text-lg font-bold">FREE</span>
        <span className="mt-0.5 block text-[10px] font-bold">worth {gbp(deal.gift.worth)}</span>
      </span>
    </section>
  );
}
