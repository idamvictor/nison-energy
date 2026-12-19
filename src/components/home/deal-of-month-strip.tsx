import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { DealCountdown } from "@/components/home/deal-countdown";
import { CURRENT_DEAL, dealPrice, gbp, instalment } from "@/lib/deals/current";
import { getDealOffer } from "@/lib/deals/queries";
import { StringLights } from "@/components/christmas/string-lights";
import { CHRISTMAS } from "@/lib/christmas";

/**
 * Homepage promo for the Deal of the Month (links to /deals); hidden once the
 * deal has ended. Both chargers + the free bag on a floating "stage", a
 * spinning badge, a flowing power line and a looping ticker (CSS loops in
 * globals.css, static under reduced motion).
 */
export async function DealOfMonthStrip() {
  const deal = CURRENT_DEAL;
  const prices = Object.values(await getDealOffer()).map((v) => v!.total);
  if (prices.length === 0) return null;
  const from = Math.min(...prices);
  const [teth, unteth] = deal.variants;

  const ticker = [
    "Fully installed",
    `Free ${deal.gift.name.toLowerCase()} worth ${gbp(deal.gift.worth)}`,
    ...deal.dealIncludes.slice(2).map((s) => s.replace(/\*$/, "")),
    "Pay in 3 with Klarna",
    "Tethered or untethered: same price",
  ];

  return (
    <section className="bg-white px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/deals"
        aria-label={`Deal of the Month: ${deal.title}, fully installed from ${dealPrice(from)}. See the deal.`}
        className="group relative mx-auto block max-w-6xl overflow-hidden bg-ink text-white [clip-path:polygon(0_0,calc(100%-44px)_0,100%_44px,100%_100%,0_100%)]"
      >
        {/* Oversized outline numeral — texture, not content */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-6 -bottom-16 font-heading text-[220px] leading-none font-bold tracking-[-0.06em] text-transparent select-none [-webkit-text-stroke:1.5px_rgb(255_255_255/0.06)] sm:text-[300px]"
        >
          7.4kW
        </span>

        {CHRISTMAS && <StringLights tone="dark" className="absolute inset-x-0 top-0 z-10" />}

        <div className="relative grid lg:grid-cols-[1.05fr_1fr]">
          {/* Copy */}
          <div className="order-2 flex flex-col gap-5 px-5 pt-2 pb-7 sm:px-8 lg:order-1 lg:px-10 lg:py-10">
            <p className="flex w-fit flex-wrap items-stretch font-mono uppercase">
              <span className="deal-shine flex items-center gap-2.5 bg-accent px-3.5 py-2 text-[15px] font-extrabold tracking-[0.14em] text-accent-foreground sm:text-[17px]">
                <span className="deal-dot-pulse size-2.5 rounded-full bg-ink" />
                Deal of the Month
              </span>
              <span className="flex items-center px-3.5 py-2 text-[13px] font-semibold tracking-[0.12em] text-white ring-1 ring-white/25 ring-inset sm:text-sm">
                {deal.badge}
              </span>
            </p>

            <div>
              <h2 className="font-heading text-[30px] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-[40px]">
                {deal.title}
              </h2>
              <p className="mt-2 text-[15px] text-white/65">{deal.tagline}</p>
            </div>

            <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
              <p className="deal-num font-heading text-[48px] leading-none font-bold tracking-[-0.03em] text-accent sm:text-[60px]">
                {dealPrice(from)}
              </p>
              <div className="pb-1.5 text-sm leading-snug">
                <p className="font-mono text-[15px] font-bold tracking-[0.1em] text-white uppercase sm:text-[17px]">Inc VAT · fully installed</p>
                <p className="text-white/80">
                  or 3 × <span className="deal-num font-semibold text-white">{gbp(instalment(from), true)}</span> with Klarna
                </p>
              </div>
            </div>

            <DealCountdown endsAt={deal.endsAt} />
            <p className="-mt-3 font-mono text-[11px] tracking-[0.12em] text-white/55 uppercase">
              Offer ends{" "}
              {new Date(deal.endsAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/London" })}
            </p>

            <span className="deal-shine inline-flex h-13 w-full items-center justify-center gap-2 bg-accent px-7 text-base font-bold text-accent-foreground transition-colors group-hover:bg-accent-strong sm:w-fit">
              Claim this offer
              <ArrowRight className="size-4.5 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </div>

          {/* Product stage */}
          <div className="relative order-1 h-[290px] sm:h-[360px] lg:order-2 lg:h-auto lg:min-h-[400px]">
            {/* Power line between the chargers — dashes flow like current */}
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
              <path
                d="M 30 80 C 42 99, 60 99, 72 76"
                fill="none"
                stroke="rgb(255 255 255 / 0.12)"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
              <path
                className="deal-power-flow"
                d="M 30 80 C 42 99, 60 99, 72 76"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeDasharray="6 8"
                strokeLinecap="square"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <StageCard
              className="top-[9%] left-[6%] w-[38%] sm:left-[9%] sm:w-[34%]"
              hoverShift="group-hover:-translate-x-2 group-hover:-rotate-1"
              rot="-3deg"
              delay="0s"
              src={teth.image}
              alt={teth.imageAlt}
              chip={teth.chip}
            />
            <StageCard
              className="top-[4%] right-[6%] w-[38%] sm:right-[9%] sm:w-[34%]"
              hoverShift="group-hover:translate-x-2 group-hover:rotate-1"
              rot="3deg"
              delay="-2.3s"
              src={unteth.image}
              alt={unteth.imageAlt}
              chip={unteth.chip}
            />

            {/* Free bag */}
            <div className="absolute bottom-[3%] left-[38%] w-[22%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-1 sm:w-[19%]">
              <div className="deal-hover bg-white p-1.5 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.6)]" style={{ ["--rot" as string]: "-8deg", animationDelay: "-1.1s" }}>
                <div className="relative aspect-[4/5]">
                  <Image src={deal.gift.image} alt={deal.gift.name} fill sizes="140px" className="object-contain" />
                </div>
                <span className="absolute -top-3 -right-4 rotate-[10deg] bg-accent px-1.5 py-0.5 text-[10px] leading-tight font-extrabold whitespace-nowrap text-accent-foreground sm:text-[11px]">
                  FREE · worth {gbp(deal.gift.worth)}
                </span>
              </div>
            </div>

            {/* Spinning badge */}
            <div aria-hidden className="absolute top-[44%] left-1/2 size-[84px] -translate-x-1/2 -translate-y-1/2 sm:size-[104px]">
              <svg viewBox="0 0 100 100" className="deal-spin absolute inset-0 size-full">
                <defs>
                  <path id="deal-badge-ring" d="M 50 50 m -38 0 a 38 38 0 1 1 76 0 a 38 38 0 1 1 -76 0" />
                </defs>
                <text className="fill-white font-mono" fontSize="9.2" fontWeight="700" letterSpacing="1.6">
                  <textPath href="#deal-badge-ring" textLength="236" lengthAdjust="spacing">
                    FULLY INSTALLED • {deal.badge.toUpperCase()} •
                  </textPath>
                </text>
              </svg>
              <div className="absolute inset-[24%] grid place-items-center rounded-full bg-accent text-accent-foreground">
                <span className="font-heading text-[13px] leading-none font-extrabold tracking-tight sm:text-[15px]">7.4kW</span>
              </div>
            </div>
          </div>
        </div>

        {/* Looping ticker */}
        <div className="deal-marquee-wrap relative overflow-hidden border-t border-accent/40 bg-white/[0.03] py-3">
          <div className="deal-marquee flex w-max">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
                {ticker.map((item) => (
                  <li key={item} className="flex items-center gap-4 pr-4 font-mono text-[12px] tracking-[0.1em] whitespace-nowrap text-white/80 uppercase">
                    {item}
                    <span aria-hidden className="size-1.5 rotate-45 bg-accent" />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </Link>
    </section>
  );
}

/** A white "plinth" card holding one charger; floats on a loop, spreads on hover. */
function StageCard({
  className,
  hoverShift,
  rot,
  delay,
  src,
  alt,
  chip,
}: {
  className: string;
  hoverShift: string;
  rot: string;
  delay: string;
  src: string;
  alt: string;
  chip: string;
}) {
  return (
    <div className={`absolute transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${hoverShift} ${className}`}>
      <div
        className="deal-hover bg-white p-2.5 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.7)] sm:p-3"
        style={{ ["--rot" as string]: rot, animationDelay: delay }}
      >
        <div className="relative aspect-[4/5]">
          <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 220px, 40vw" className="object-contain" />
        </div>
        <span className="mt-2 block bg-ink px-2 py-1 text-center font-mono text-[10px] tracking-[0.12em] text-white uppercase sm:text-[11px]">
          {chip}
        </span>
      </div>
    </div>
  );
}
