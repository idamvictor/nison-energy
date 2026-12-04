"use client";

import Image from "next/image";
import { Check, Star } from "lucide-react";

import { Reveal } from "@/components/shared/reveal";
import { Panel, TickMark, useCountUp } from "@/components/deals/deal-ui";
import { KlarnaPill } from "@/components/deals/klarna-plans-dialog";
import { gbp, instalment, type Deal, type DealOffer, type DealVariant, type DealVariantKey } from "@/lib/deals/current";
import { cn } from "@/lib/utils";

/** Step 01 — the deal itself: both chargers, the gift, features and what's included. */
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
  return (
    <div className="flex flex-col gap-5">
      {/* Heading */}
      <div className="text-center">
        <span className="deal-pop inline-flex items-center gap-1.5 bg-foreground px-3.5 py-1.5 text-xs font-extrabold tracking-[0.1em] text-accent uppercase">
          <Star className="size-3.5 fill-accent" />
          {deal.badge}
        </span>
        <p className="mt-3 text-xs font-bold tracking-[0.08em] text-primary-ink uppercase">{deal.eyebrow}</p>
        <h1 className="mt-1 font-heading text-[28px] leading-[1.1] font-semibold tracking-[-0.03em] text-foreground sm:text-[38px]">
          {deal.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-[15px]">{deal.tagline}</p>
      </div>

      {/* The two chargers */}
      <div role="radiogroup" aria-label="Choose your charger" className="mt-2 grid gap-8 sm:grid-cols-2 sm:gap-6 xl:gap-8">
        {deal.variants.filter((v) => offer[v.key]).map((v, i) => (
          <VariantCard
            key={v.key}
            deal={deal}
            price={offer[v.key]!.total}
            v={v}
            index={i}
            selected={variant === v.key}
            onSelect={() => onVariant(v.key)}
            onSeePlans={onSeePlans}
          />
        ))}
      </div>

      {/* Free gift */}
      <Reveal>
        <GiftBanner deal={deal} />
      </Reveal>

      {/* Both chargers feature */}
      <Reveal>
        <Panel title="Both chargers feature">
          <ul className="grid gap-x-5 gap-y-2.5 sm:grid-cols-2">
            {deal.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-[13.5px] leading-snug text-foreground/85">
                <Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} />
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-4 inline-flex items-center gap-3 border border-[var(--deal-line)] bg-[var(--deal-wash)] px-3.5 py-2.5">
            <Image src={deal.octopus.image} alt="Octopus Energy logo" width={252} height={148} className="h-7 w-auto bg-white" />
            <span className="text-xs leading-tight">
              <strong className="block text-foreground">{deal.octopus.name}</strong>
              <span className="text-muted-foreground">{deal.octopus.note}</span>
            </span>
          </div>
        </Panel>
      </Reveal>

      {/* What's the deal + standard installation */}
      <Reveal>
        <section className="border border-[var(--deal-line)] bg-white">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 bg-secondary/60 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground">What&apos;s the deal</h2>
              <p className="deal-num font-heading text-[32px] leading-tight font-bold tracking-[-0.03em] text-foreground">
                {gbp(offer[variant]?.total ?? 0, true)} <span className="text-[13px] font-bold tracking-normal text-foreground/70">INC VAT INSTALLED</span>
              </p>
            </div>
            <ul className="grid flex-[1_1_360px] gap-x-4 gap-y-1.5 text-[13.5px] font-medium text-foreground sm:grid-cols-2">
              {deal.dealIncludes.map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Check className="size-4 shrink-0 text-success" strokeWidth={3} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-heading text-base font-semibold text-foreground">* What&apos;s included in your Standard Installation</h3>
              <span className="bg-success/12 px-2.5 py-1 text-xs font-semibold text-success">{deal.installPill}</span>
            </div>
            <div className="grid gap-x-5 gap-y-3.5 sm:grid-cols-2">
              {deal.installIncludes.map((item) => (
                <div key={item.title} className="flex items-start gap-2.5">
                  <TickMark />
                  <div className="text-[12.5px] leading-snug text-muted-foreground">
                    <strong className="block text-[13.5px] text-foreground">{item.title}</strong>
                    {item.body}
                  </div>
                </div>
              ))}
            </div>
            <p className="border-t border-[var(--deal-line)] pt-3 text-xs text-muted-foreground">{deal.installFootnote}</p>
          </div>
        </section>
      </Reveal>

      {/* How it works */}
      <Reveal>
        <Panel title="How your installation works">
          <ol className="relative grid gap-4 sm:grid-cols-2 sm:gap-x-6">
            {deal.process.map((p, i) => (
              <li key={p.title} className="flex gap-3">
                <span className="deal-num grid size-8 shrink-0 place-items-center bg-foreground font-mono text-xs text-background">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-[13px] leading-snug text-muted-foreground">
                  <strong className="block text-[14px] text-foreground">{p.title}</strong>
                  {p.body}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      </Reveal>
    </div>
  );
}

function VariantCard({
  deal,
  price,
  v,
  index,
  selected,
  onSelect,
  onSeePlans,
}: {
  deal: Deal;
  price: number;
  v: DealVariant;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onSeePlans: () => void;
}) {
  const [priceRef, shown] = useCountUp<HTMLDivElement>(price);
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "deal-press deal-reveal group relative flex cursor-pointer flex-col gap-3 bg-white p-3 ring-inset transition-[box-shadow] duration-300 ease-[var(--ease-reveal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-ink sm:p-4",
        selected ? "ring-2 ring-foreground shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]" : "ring-1 ring-[var(--deal-line-strong)] hover:ring-foreground/40",
      )}
      style={{ animationDelay: `${120 + index * 90}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="bg-foreground px-2 py-1 text-[11px] font-bold tracking-[0.06em] text-background uppercase">{v.chip}</span>
        <span className="text-[11.5px] text-muted-foreground">
          SKU: <strong className="font-mono text-foreground">{v.sku}</strong>
        </span>
      </div>

      <div className="relative grid h-72 place-items-center bg-[var(--deal-wash)] sm:h-80 xl:h-[22rem]">
        <Image
          src={v.image}
          alt={v.imageAlt}
          width={600}
          height={780}
          sizes="(min-width: 1024px) 440px, (min-width: 640px) 50vw, 90vw"
          className="h-[86%] w-auto object-contain transition-transform duration-700 ease-[var(--ease-reveal)] group-hover:scale-[1.04]"
        />
        {/* Top pick sticker — overhangs the image corner */}
        <div
          className="deal-float absolute -top-4 -left-4 z-10 flex size-[84px] sm:size-[96px] flex-col items-center justify-center rounded-full border-2 border-dashed border-foreground bg-accent text-center leading-[1.05] text-foreground shadow-[0_0_0_4px_var(--accent),0_10px_20px_rgb(15_23_42/0.25)]"
          style={{ ["--rot" as string]: "-12deg", transform: "rotate(-12deg)" }}
        >
          <span className="text-[9px] font-extrabold tracking-[0.08em] sm:text-[10px]">{deal.month.toUpperCase()}&apos;S</span>
          <span className="my-0.5 font-heading text-lg leading-none font-bold sm:text-xl">TOP</span>
          <span className="text-[11px] font-extrabold tracking-[0.14em] sm:text-xs">PICK</span>
        </div>
        {/* Free bag tag */}
        <div className="absolute right-2 bottom-2 flex rotate-[5deg] items-center gap-1.5 bg-white py-1.5 pr-2 pl-1.5 shadow-[0_10px_24px_rgb(15_23_42/0.18)] transition-transform duration-500 group-hover:rotate-0">
          <Image src={deal.gift.image} alt="" width={46} height={58} className="h-12 w-auto object-contain" />
          <span className="flex flex-col leading-tight">
            <span className="bg-accent px-1.5 py-0.5 text-[11px] font-extrabold text-accent-foreground">FREE</span>
            <span className="mt-0.5 text-[11px] font-semibold text-foreground/75">{gbp(deal.gift.worth)} bag</span>
          </span>
        </div>
        {/* Selected marker */}
        <span
          className={cn(
            "absolute top-2 right-2 grid size-7 place-items-center ring-1 ring-inset transition-colors",
            selected ? "bg-foreground text-background ring-foreground" : "bg-white ring-[var(--deal-line-strong)]",
          )}
        >
          {selected && <Check key="on" className="deal-check-in size-4" strokeWidth={3} />}
        </span>
      </div>

      <div className="text-center">
        <strong className="block font-heading text-lg text-foreground">{v.name}</strong>
        <span className="text-[13px] text-muted-foreground">{v.sub}</span>
      </div>

      <div ref={priceRef} className="deal-shine bg-foreground px-3 py-3.5 text-center text-background">
        <div className="deal-num font-heading text-[58px] leading-none font-bold tracking-[-0.03em] text-accent sm:text-[64px]">
          {gbp(shown, true)}
        </div>
        <div className="mt-1.5 text-[13px] font-bold tracking-[0.06em] uppercase">Inc VAT · Fully installed</div>
      </div>

      <div className="text-center text-[13px] leading-relaxed">
        3 interest-free payments of <strong className="deal-num">{gbp(instalment(price), true)}</strong> with <KlarnaPill />{" "}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSeePlans();
          }}
          className="font-bold text-foreground underline decoration-dotted underline-offset-4 hover:text-primary-ink"
        >
          See plans
        </button>
        <br />
        <span className="text-[11.5px] text-muted-foreground">18+, T&amp;Cs apply. Credit subject to status.</span>
      </div>
    </div>
  );
}

function GiftBanner({ deal }: { deal: Deal }) {
  return (
    <section className="relative mt-8 flex min-h-[200px] items-center bg-foreground p-6 pr-6 text-background sm:pr-[230px]">
      <div className="flex max-w-md flex-col gap-1.5">
        <span className="text-xs font-extrabold tracking-[0.12em] text-accent uppercase">{deal.gift.eyebrow}</span>
        <strong className="font-heading text-[26px] leading-[1.1] sm:text-[32px]">{deal.gift.title}</strong>
        <span className="text-[15px] leading-snug text-background/70">{deal.gift.body}</span>
      </div>
      <div className="deal-float absolute -top-8 right-7 hidden w-44 bg-white p-2.5 pb-3 text-center shadow-[0_18px_40px_rgb(0_0_0/0.45)] sm:block" style={{ ["--rot" as string]: "6deg", transform: "rotate(6deg)" }}>
        <Image src={deal.gift.image} alt="Black EV charging cable bag with lime trim" width={400} height={460} className="mx-auto h-[170px] w-auto object-contain" />
        <span className="text-xs font-bold text-foreground">{deal.gift.name}</span>
        <div
          className="deal-pop absolute -top-5 -left-6 flex size-[84px] flex-col items-center justify-center rounded-full bg-accent leading-none text-accent-foreground shadow-[0_8px_18px_rgb(0_0_0/0.3)]"
          style={{ ["--rot" as string]: "-18deg", transform: "rotate(-18deg)" }}
        >
          <span className="font-heading text-xl font-bold">FREE</span>
          <span className="mt-1 text-[11px] font-bold">worth {gbp(deal.gift.worth)}</span>
        </div>
      </div>
    </section>
  );
}
