import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SiteHeader } from "@/components/shared/site-header";
import { ChargerHero, type HeroHighlight } from "@/components/shared/charger-hero";
import { CommercialCatalog } from "@/components/workplace-charging/commercial-catalog";
import { Reveal } from "@/components/shared/reveal";
import { Button } from "@/components/ui/button";
import { FaqSection } from "@/components/home/faq-section";
import { HelpSection } from "@/components/shared/help-section";
import { SiteFooter } from "@/components/shared/site-footer";
import { commercialFaqCategories } from "@/lib/content/faqs";
import { getCommercialCatalog } from "@/lib/catalog/queries";
import { BadgePoundSterling, CarFront, Gauge, MessageCircle } from "lucide-react";
import { COMPANY } from "@/lib/company";
import { whatsappUrl } from "@/lib/whatsapp";

const WORKPLACE_QUOTE_HREF = "/contact-us?reason=workplace";

// Typical workplace needs, as the hero's bottom row.
const HIGHLIGHTS: HeroHighlight[] = [
  { icon: <Gauge className="size-5" aria-hidden />, title: "Load balancing" },
  { icon: <CarFront className="size-5" aria-hidden />, title: "Fleet & multi-bay setups" },
  { icon: <BadgePoundSterling className="size-5" aria-hidden />, title: "Workplace Charging Scheme grant support" },
];

// Unsplash Licence (free): "White electric car charging at a station", smart-me AG.
const HERO_IMAGE = "/media/heroes/commercial-workplace-charging.jpg";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Commercial Chargers | Ocunio Energy",
  description:
    "Commercial EV charger installation for offices, depots and car parks, backed by the OZEV Workplace Charging Scheme.",
};

export default async function WorkplaceChargingPage() {
  const products = await getCommercialCatalog();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <ChargerHero
          image={HERO_IMAGE}
          imageAlt="White electric car plugged into a pedestal charger in a car park"
          imagePosition="center 60%"
          imageRight
          eyebrow="Workplace & Fleet Charging"
          title="Commercial Chargers"
          subtitle="Scalable commercial EV charger installations for offices, depots and car parks, backed by OZEV workplace funding."
          highlights={HIGHLIGHTS}
        >
          <Button
            size="lg"
            variant="cta"
            className="mt-5 h-auto min-h-10 px-5 py-2 text-left text-sm whitespace-normal"
            nativeButton={false}
            render={<Link href={WORKPLACE_QUOTE_HREF} />}
          >
            Request a Free Site Assessment / Workplace Quote
          </Button>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-white/75">
            <MessageCircle className="size-4 shrink-0" aria-hidden />
            Prefer to talk?
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-white underline underline-offset-2 hover:text-white/80"
            >
              WhatsApp {COMPANY.whatsappDisplay}
            </a>
            <span aria-hidden>·</span>
            <Link href={WORKPLACE_QUOTE_HREF} className="font-medium text-white underline underline-offset-2 hover:text-white/80">
              Request a callback
            </Link>
          </p>
        </ChargerHero>

        <Suspense fallback={null}>
          <CommercialCatalog products={products} />
        </Suspense>

        <section className="relative isolate overflow-hidden bg-ink text-white">
          <div aria-hidden className="absolute -top-40 left-1/2 -z-10 size-[520px] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />
          <div aria-hidden className="absolute -bottom-40 -right-20 -z-10 size-[380px] rounded-full bg-accent/15 blur-[110px]" />
          <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
            <Reveal>
              <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
                Ready To Charge Your Fleet?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-white/70">
                Tell us about your site and we&apos;ll come back with a free,
                no-obligation quote.
              </p>
              <Button
                size="lg"
                variant="cta"
                className="mt-8 h-12 px-6 text-base"
                nativeButton={false}
                render={<Link href="/contact-us" />}
              >
                Talk to our team
              </Button>
            </Reveal>
          </div>
        </section>

        <FaqSection
          categories={commercialFaqCategories}
          title="Workplace & Commercial FAQs"
        />
        <HelpSection />
      </main>
      <SiteFooter />
    </div>
  );
}
