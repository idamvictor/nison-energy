import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Gift } from "lucide-react";

import { CURRENT_DEAL, gbp } from "@/lib/deals/current";

/** Homepage promo for the Deal of the Month (links to /deals). */
export function DealOfMonthStrip() {
  const deal = CURRENT_DEAL;
  return (
    <section className="bg-white px-4 py-6 sm:px-6 lg:px-8">
      <Link
        href="/deals"
        className="deal-shine group mx-auto flex max-w-6xl flex-col items-center gap-5 bg-ink px-5 py-5 text-white transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 sm:flex-row sm:gap-6 sm:px-7"
      >
        <div className="relative grid size-24 shrink-0 place-items-center bg-white sm:size-28">
          <Image
            src={deal.variants[0].image}
            alt="VCHRGD Seven EV charger"
            width={120}
            height={156}
            className="h-[88%] w-auto object-contain transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute -top-2 -right-3 rotate-[8deg] bg-accent px-1.5 py-0.5 text-[10px] font-extrabold text-accent-foreground">
            FREE BAG
          </span>
        </div>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="flex items-center justify-center gap-2 text-xs font-extrabold tracking-[0.12em] text-accent uppercase sm:justify-start">
            <span className="deal-dot-pulse size-2 rounded-full bg-accent" />
            Deal of the Month · {deal.badge}
          </p>
          <p className="mt-1.5 font-heading text-xl leading-tight font-semibold tracking-[-0.02em] sm:text-2xl">
            VCHRGD Seven fully installed{" "}
            <span className="text-accent">{gbp(deal.price)}</span>
          </p>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-white/70 sm:justify-start">
            <Gift className="size-4 text-accent" /> Plus a free {deal.gift.name.toLowerCase()}, worth {gbp(deal.gift.worth)}
          </p>
        </div>
        <span className="inline-flex h-12 shrink-0 items-center gap-2 bg-accent px-6 text-[15px] font-bold text-accent-foreground transition-colors group-hover:bg-accent-strong">
          See the deal <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
        </span>
      </Link>
    </section>
  );
}
