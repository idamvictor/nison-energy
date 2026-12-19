import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ACCREDITATION_BADGES } from "@/components/about/accreditation-badge";
import logoMark from "@/app/icon.png";
import { HeroFlurry } from "@/components/christmas/hero-flurry";
import { CHRISTMAS } from "@/lib/christmas";

const BUTTON_SIZE = "h-14 rounded-xl px-8 text-base font-bold sm:text-lg";

/**
 * Home page hero: centred, text-led — trust pill, headline with the
 * "from" price, the pitch, and two calls to action (browse chargers / check
 * OZEV eligibility) plus a trade-buyer link, over a faded static logo mark.
 * Brand roles: ink text, orange conversion button + markers, primary-ink blue
 * text, cyan only as a soft tint. Replaces the earlier Figma banner
 * (src/components/home/hero-banner.tsx, kept for reference).
 */
export function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-linear-to-b from-secondary/70 to-white">
      {/* Faded, greyed logo mark — static, decorative. */}
      <Image
        src={logoMark}
        alt=""
        aria-hidden
        priority
        sizes="(min-width: 1024px) 560px, 320px"
        className="pointer-events-none absolute top-1/2 left-1/2 w-80 max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.06] grayscale select-none lg:-right-24 lg:left-auto lg:w-140 lg:translate-x-0"
      />

      {CHRISTMAS && <HeroFlurry />}

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center px-4 py-12 text-center sm:px-6 sm:py-16 lg:py-20">
        {/* Trust pill */}
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-border bg-white/90 px-4 py-2 text-xs font-semibold text-foreground shadow-sm backdrop-blur-sm sm:px-5 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex" aria-label="5 stars">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} aria-hidden className="size-3 fill-accent text-accent sm:size-3.5" />
              ))}
            </span>
            5/5 Rated
          </span>
          <span aria-hidden className="text-border">•</span>
          <span className="inline-flex items-center gap-1 text-primary-ink">
            <CheckCircle2 aria-hidden className="size-4 fill-primary-ink text-white" />
            OZEV Approved Installer
          </span>
          <span aria-hidden className="text-border">•</span>
          <span>Pay in 3 with Klarna/PayPal</span>
        </div>

        <h1 className="font-heading mt-6 text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] text-foreground sm:text-5xl lg:text-7xl">
          Home EV Chargers, Supplied &amp; Fitted <span className="text-accent-strong">From £769</span>
        </h1>

        <p className="mt-6 max-w-5xl text-base leading-relaxed text-muted-foreground sm:text-xl">
          Buy your EV charger and installation online—at a fixed, all-inclusive price. Cut charging costs by up to 70%
          with <strong className="font-semibold text-foreground">Octopus, OVO, EDF &amp; E.ON</strong> smart tariffs,
          charge for free from excess solar, or take up to £500 off at checkout with an OZEV grant. Add your charger to
          your basket, check out online, spread the cost in 3 with Klarna or PayPal, and get fitted in days.
        </p>

        <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
          {/* Jumps to "Our Best-Selling Chargers" (#chargers, src/components/home/product-grid.tsx). */}
          <Button variant="cta" className={BUTTON_SIZE} nativeButton={false} render={<a href="#chargers" />}>
            Find My Charger &amp; Price <span aria-hidden>→</span>
          </Button>
          <Button
            variant="outline"
            className={BUTTON_SIZE}
            nativeButton={false}
            render={<Link href="/ozev-grant-guide" />}
          >
            Check £500 OZEV Grant
          </Button>
        </div>

        <p className="mt-6 text-sm text-muted-foreground">
          Are you an electrician or trade buyer?{" "}
          <Link
            href="/cables"
            className="font-semibold whitespace-nowrap text-primary-ink underline decoration-primary-ink/40 underline-offset-4 hover:decoration-primary-ink"
          >
            Shop EV Ultra Kits &amp; Circuit Protection →
          </Link>
        </p>

        {/* Accreditation logos, small (same images as the section at the bottom). */}
        <div className="mt-8 flex flex-col items-center gap-3 sm:mt-10">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {ACCREDITATION_BADGES.map((badge) => (
              <div
                key={badge.src}
                className="flex h-12 items-center rounded-lg border border-border bg-white px-3 shadow-sm sm:h-14"
              >
                <Image
                  src={badge.src}
                  alt={badge.alt}
                  width={badge.width}
                  height={badge.height}
                  className="h-8 w-auto object-contain sm:h-10"
                />
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            OZEV approved EV charger installations carried out by certified installers.
          </p>
        </div>
      </div>
    </section>
  );
}
