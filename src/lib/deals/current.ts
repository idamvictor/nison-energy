// Deal of the Month. Copy is the client's (vchrgd-seven-portrait_2.html), word
// for word; prices are NOT here — they come from the products in the DB
// (getDealOffer, src/lib/deals/queries.ts), so the deal always matches checkout.
// Swap the copy / SKUs monthly.

/** areaOfEnquiry on leads captured by the deal flow (admin source filter + "Won" matching). */
export const DEAL_AREA = "Deal of the Month";

export type DealVariantKey = "teth" | "unteth";

export type DealVariant = {
  key: DealVariantKey;
  chip: string;
  name: string;
  sub: string;
  sku: string;
  image: string;
  imageAlt: string;
};

export type Deal = {
  month: string;
  /** When the deal ends (ISO, UK time) — drives the homepage countdown. */
  endsAt: string;
  badge: string;
  eyebrow: string;
  title: string;
  tagline: string;
  variants: DealVariant[];
  gift: { eyebrow: string; title: string; body: string; name: string; worth: number; image: string };
  features: string[];
  octopus: { image: string; name: string; note: string };
  dealIncludes: string[];
  installIncludes: { title: string; body: string }[];
  installFootnote: string;
  /** "Your Installation Journey" — our process (our own /virtual-survey). */
  process: { title: string; body: string }[];
};

export const CURRENT_DEAL: Deal = {
  month: "December",
  endsAt: "2026-12-31T23:59:59Z",
  badge: "December's Top Pick",
  eyebrow: "Home EV charger · fully installed",
  title: "VCHRGD Seven 7.4kW EV Charger",
  tagline: "Tethered or untethered: same price, same installation.",
  variants: [
    {
      key: "teth",
      chip: "Tethered",
      name: "7.4kW Tethered",
      sub: "5m Type 2 cable attached",
      sku: "E007STH-01",
      image: "/deals/vchrgd-seven/tethered.jpg",
      imageAlt: "VCHRGD Seven tethered charger in matte black with coiled Type 2 cable",
    },
    {
      key: "unteth",
      chip: "Untethered",
      name: "7.4kW Untethered",
      sub: "Type 2 socket, use your own cable",
      sku: "E007SUH-01",
      image: "/deals/vchrgd-seven/untethered.jpg",
      imageAlt: "VCHRGD Seven untethered charger in matte black with Type 2 socket",
    },
  ],
  gift: {
    eyebrow: "Free gift with every installation",
    title: "EV Charging Cable Bag included",
    body: "Worth £20, included at no extra cost.",
    name: "EV Charging Cable Bag",
    worth: 20,
    image: "/deals/vchrgd-seven/cable-bag.jpg",
  },
  features: [
    "VCHRGD SEVEN 7kW output",
    "5m tethered Type 2 cable or untethered Type 2 socket",
    "Adjustable 6A–32A charging current",
    "Built-in PEN fault detection",
    "AC/DC earth leakage protection",
    "Wall or pedestal mounting",
    "WiFi, Bluetooth, RFID, OCPP 1.6",
    "App control & dynamic load management",
    "IP55 weatherproof, matte black",
    "3-year warranty",
  ],
  octopus: { image: "/deals/vchrgd-seven/octopus.jpg", name: "Octopus Energy", note: "Smart tariff compatible" },
  dealIncludes: [
    "VCHRGD Seven 7kW EV charger",
    "Standard Installation*",
    "OZEV-approved charger",
    "NICEIC & NAPIT certified installers",
    "DNO application handled",
  ],
  installIncludes: [
    {
      title: "Up to 10m EV Ultra cable",
      body: "Neat surface-clipped 3-core power and Cat5e from consumer unit to charger.",
    },
    {
      title: "Type A RCBO & surge protection",
      body: "Dedicated 40A mini consumer unit with SPD and PEN fault protection to BS 7671.",
    },
    { title: "DNO notification paperwork", body: "We handle all DNO notifications and EIC safety certificates." },
    {
      title: "Mobile app & tariff handover",
      body: "Wi-Fi commissioning, CT clamp load balancing and smart tariff pairing.",
    },
    { title: "5-year workmanship warranty", body: "Alongside your 3-year manufacturer hardware warranty." },
    { title: "Full BS 7671 testing & certification", body: "Fully tested, certified and configured before we leave." },
  ],
  installFootnote:
    "Every installation includes full BS 7671 electrical testing and certification, plus Wi-Fi and app configuration, so your charger is ready to use before we leave.",
  process: [
    { title: "Order & payment", body: "Select your charger and pay safely online, or split into 3 payments via Klarna" },
    {
      title: "Virtual survey",
      body: "Complete your virtual survey by capturing and uploading photos of your fuse box, charger location, and other required items as directed",
    },
    { title: "Review", body: "Our engineers check your submission to verify that the uploaded information meets standard requirements." },
    { title: "Charger delivery", body: "Your unit and complimentary cable bag will arrive before your fitting day." },
    { title: "Confirmation", body: "We'll work with you to choose and confirm a suitable installation date" },
    { title: "Installation", body: "We install, test, certify and configure the app, so you're ready to charge" },
  ],
};

export const STEPS = ["Charger", "Details", "Your home", "Payment"] as const;

/** Live price of one variant, from its DB product (charger + standard installation). */
export type DealVariantPrice = {
  productId: string;
  name: string;
  brand: string;
  chargerPrice: number;
  installFee: number;
  /** Inc VAT, charger + standard installation — what checkout charges. */
  total: number;
  cableLength: string | null;
  /** Product image for the cart line (falls back to the deal artwork). */
  image: string;
};

/** Variant key → live price; variants missing/inactive in the DB are absent. */
export type DealOffer = Partial<Record<DealVariantKey, DealVariantPrice>>;

/** Klarna pay-in-3 instalment, rounded to the penny. */
export const instalment = (price: number) => Math.round((price / 3) * 100) / 100;

/** Advertised deal price: rounded to whole pounds (£880.60 → £881). Display only; checkout charges the exact total. */
export const dealPrice = (n: number) => gbp(Math.round(n), false);

/** £880 for whole pounds, £880.60 otherwise (or always with pence when asked). */
export const gbp = (n: number, pence = !Number.isInteger(n)) =>
  n.toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: pence ? 2 : 0,
    maximumFractionDigits: pence ? 2 : 0,
  });
