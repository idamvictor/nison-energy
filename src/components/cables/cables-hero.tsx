"use client";

import { useSearchParams } from "next/navigation";

import { PageHero } from "@/components/shared/page-hero";
import { cableTypes, cableTypeSlug } from "@/lib/catalog/types";

/** All tab: the Trade Counter as a whole. */
const ALL = {
  eyebrow: "For installers & trade buyers",
  title: "Trade Counter",
  subtitle:
    "Everything you need for EV charger installs in one place: Doncaster Cables EV Ultra cable and meter tails, complete install kits, cable management, and genuine Matt:e and Whitecliffe circuit protection. Stocked for the trade, with free UK delivery on orders over £120.",
};

/** Cable tabs without their own copy (Meter Tails, Cable Management). */
const DEFAULT = {
  title: "Cables",
  subtitle:
    "EV Ultra SWA and Tuff cables from Doncaster cables, meter tails, and complete install kits, used by our own engineers and stocked for the trade.",
};

/** Per-tab hero copy (the client's wording, word for word); other tabs use the Cables hero. */
const HERO_BY_TYPE: Partial<Record<(typeof cableTypes)[number], { title: string; subtitle: string }>> = {
  "EV Ultra Install Kit": {
    title: "EV Installation Kits",
    subtitle:
      "Everything you need for a clean, compliant EV charger install, in one box. You get Doncaster Cables EV Ultra cable, meter tails, cable management and circuit protection, all made to work together. One kit covers most of the materials an installer needs for a typical job, so you spend less time sourcing parts and more time fitting chargers. It’s stocked for trade, with free UK delivery on orders over £120 and the option to pay in 3 with PayPal or Klarna.",
  },
};

/** The All-tab hero (also the server-rendered fallback). */
export function CablesDefaultHero() {
  return <PageHero align="left" eyebrow={ALL.eyebrow} title={ALL.title} subtitle={ALL.subtitle} />;
}

/** /cables hero, following the ?type= tab. */
export function CablesHero() {
  const typeSlug = useSearchParams().get("type");
  const type = cableTypes.find((t) => cableTypeSlug[t] === typeSlug);
  if (!type) return <CablesDefaultHero />;
  const hero = HERO_BY_TYPE[type] || DEFAULT;
  return <PageHero align="left" eyebrow="Trade Counter" title={hero.title} subtitle={hero.subtitle} />;
}
