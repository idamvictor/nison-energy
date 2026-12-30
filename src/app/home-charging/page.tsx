import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown, ClipboardCheck, MapPin, Star } from "lucide-react";

import { SiteHeader } from "@/components/shared/site-header";
import { ChargerHero, type HeroHighlight } from "@/components/shared/charger-hero";
import { Button } from "@/components/ui/button";
import { ACCREDITATION_BADGES } from "@/components/about/accreditation-badge";
import { HomeChargingCatalog } from "@/components/home-charging/home-charging-catalog";
import { FaqSection } from "@/components/home/faq-section";
import { HelpSection } from "@/components/shared/help-section";
import { SiteFooter } from "@/components/shared/site-footer";
import { residentialFaqCategories } from "@/lib/content/faqs";
import { getResidentialCatalog } from "@/lib/catalog/queries";
import type { DealFeature } from "@/components/home-charging/deal-feature-card";
import { CURRENT_DEAL } from "@/lib/deals/current";
import { getDealOffer } from "@/lib/deals/queries";

// Prerendered, but admin catalog edits `revalidatePath` this route immediately.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Residential Chargers | Ocunio Energy",
  description:
    "Browse our full range of OZEV-approved home EV chargers, professionally installed by certified engineers.",
};

// Unsplash Licence (free): "Electric car charging at a modern home with solar panels", Christian Rebero Twahirwa.
const HERO_IMAGE = "/media/heroes/residential-home-charging.jpg";

// The trust strip, as the hero's bottom row.
const HIGHLIGHTS: HeroHighlight[] = [
  {
    icon: (
      <span className="flex items-center gap-1">
        {ACCREDITATION_BADGES.map((badge) => (
          <Image
            key={badge.src}
            src={badge.src}
            alt={badge.alt}
            width={badge.width}
            height={badge.height}
            className="h-5 w-auto rounded bg-white object-contain px-0.5"
          />
        ))}
      </span>
    ),
    title: "NICEIC & OZEV approved installers",
  },
  {
    icon: (
      <span className="flex items-center gap-0.5 text-accent" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className="size-3 fill-current" />
        ))}
      </span>
    ),
    title: (
      <>
        <span className="font-semibold">5.0</span> on Google
      </>
    ),
    href: "/#reviews",
  },
  {
    icon: <MapPin className="size-5" aria-hidden />,
    title: "We deliver and install across the UK",
  },
];

/** Deal of the Month card for the featured row: null once the deal has ended or has no live price. */
function dealFeature(prices: number[]): DealFeature | null {
  if (prices.length === 0 || Date.now() >= new Date(CURRENT_DEAL.endsAt).getTime()) return null;
  const [variant] = CURRENT_DEAL.variants;
  return {
    title: CURRENT_DEAL.title,
    tagline: CURRENT_DEAL.tagline,
    image: variant.image,
    imageAlt: variant.imageAlt,
    from: Math.min(...prices),
  };
}

export default async function HomeChargingPage() {
  const [products, offer] = await Promise.all([getResidentialCatalog(), getDealOffer()]);
  const deal = dealFeature(Object.values(offer).map((v) => v!.total));
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <ChargerHero
          image={HERO_IMAGE}
          imageAlt="Electric car charging from a wall-mounted home charger outside a modern house"
          imagePosition="70% center"
          eyebrow="Supply & UK Installation Available · OZEV-Approved Installers"
          title="Residential Chargers"
          subtitle={
            <>
              <p>Our full range of OZEV-approved home chargers, professionally installed by certified engineers.</p>
              <p className="mt-2 font-semibold text-accent">Up to £500 Off for Eligible Renters &amp; Flat Owners</p>
            </>
          }
          highlights={HIGHLIGHTS}
        >
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button
              size="lg"
              variant="cta"
              className="h-10 gap-2 px-5 text-sm"
              nativeButton={false}
              render={<Link href="/virtual-survey" />}
            >
              <ClipboardCheck className="size-4" />
              Start your virtual survey
            </Button>
            <Link
              href="#catalog-results"
              className="inline-flex h-10 items-center gap-2 rounded-lg px-5 text-sm font-medium text-white ring-1 ring-white/35 transition-colors hover:bg-white/10"
            >
              Browse chargers
              <ArrowDown className="size-4" />
            </Link>
          </div>
        </ChargerHero>
        <Suspense fallback={null}>
          <HomeChargingCatalog products={products} deal={deal} />
        </Suspense>
        <FaqSection
          categories={residentialFaqCategories}
          title="Residential Charger FAQs"
        />
        <HelpSection />
      </main>
      <SiteFooter />
    </div>
  );
}
