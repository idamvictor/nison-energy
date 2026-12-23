export type Faq = {
  question: string;
  answer: string;
  link?: { label: string; href: string };
};
export type FaqCategory = { category: string; items: Faq[] };

// Client copy, word for word. Blank lines separate paragraphs (FaqSection
// renders one <p> per paragraph).
const INSTALL_POSTCODE_FAQ: Faq = {
  question: "Why does the installation price depend on my postcode?",
  answer: [
    "A standard installation costs £499 including VAT. If you live in or around the M25, or in nearby parts of Hertfordshire, it's £420 including VAT.",
    "The £420 price covers London and the M25 area, including Watford, plus St Albans, Harpenden, Hatfield, Welwyn, Welwyn Garden City, Hertford, Knebworth and Stevenage. Enter your postcode on any charger page to see your price.",
    "The installation is the same wherever you live. Both prices cover a standard installation and don't include the charger. If your home needs extra work, we'll quote for it after your survey, before anything starts.",
  ].join("\n\n"),
};

// General site-wide FAQ, shown on the home page.
export const homeFaqCategories: FaqCategory[] = [
  {
    category: "Ordering & Delivery",
    items: [
      {
        question:
          "What's the difference between buying a charger online and having it installed by you?",
        answer:
          "When you order through our site, you can choose to purchase the charger only or bundle it with professional installation by one of our certified engineers. If you already have a charger and just need it fitted, we can also arrange installation separately.",
      },
      {
        question: "Can I pay in instalments?",
        answer:
          "Yes, we offer buy now, pay later options (such as pay in 3) with Paypal and Klarna at checkout for eligible orders, in addition to full upfront payment.",
      },
      {
        question: "What payment methods do you accept?",
        answer:
          "We accept all major debit/credit cards, bank transfers, and online payments through our secure checkout.",
      },
      {
        question: "Can I cancel my order?",
        answer:
          "Yes, orders can be cancelled free of charge before dispatch. Once shipped or installation is scheduled, our standard cancellation policy applies.",
      },
      {
        question: "How quickly will my order be delivered?",
        answer:
          "Standard delivery typically takes 1–3 working days from order confirmation. Installation slots are then booked separately.",
      },
      {
        question: "Can I request delivery on a specific date?",
        answer:
          "Yes, we're happy to coordinate a preferred delivery date where possible. Just let our team know via customer support.",
      },
      {
        question: "Do you offer nationwide delivery?",
        answer:
          "Yes, we deliver and install across the UK. Coverage and lead times may vary slightly depending on your location.",
      },
      {
        question:
          "What's the difference between a tethered and untethered charger?",
        answer:
          "A tethered charger comes with a permanently attached cable, so you just plug straight into your car. An untethered charger has a socket instead, meaning you connect your own separate Type 2 cable — offering more flexibility if you drive different vehicles with different cable needs.",
      },
    ],
  },
  {
    category: "Installation",
    items: [
      {
        question: "Do I need a home survey before installation?",
        answer:
          "Yes. We carry out remote surveys to check your electrical supply, mounting location, and cable routing, so we can confirm the right charger and installation plan for your property.",
      },
      {
        question: "How long does installation take once I've ordered?",
        answer:
          "Most residential installations are completed within a few days to a couple of weeks of your survey, depending on your location and the complexity of the job (for example, if additional electrical work is needed).",
      },
      {
        question:
          "What happens if my property isn't suitable for the charger I've chosen?",
        answer:
          "If a survey identifies an issue — such as insufficient supply capacity or an unsuitable mounting point — we'll recommend a suitable alternative charger or installation approach, or advise on any additional electrical work required before we proceed.",
      },
      {
        question:
          "Can I install the charger myself instead of using your installation service?",
        answer:
          "We strongly recommend professional installation. EV chargers involve specialist electrical work, and self-installation can invalidate your warranty, breach UK wiring regulations, and affect eligibility for OZEV grant funding, which requires installation by an approved installer.",
      },
      {
        question: "Do I need planning permission to install a home EV charger?",
        answer:
          "Most domestic installations don't require planning permission. However, some exceptions apply — for example, installations on listed buildings, in conservation areas, or where the unit would be mounted on a wall facing a highway in certain circumstances. We can advise on this during your survey.",
      },
      {
        question: "What if I rent my property or live in a flat/apartment?",
        answer:
          "You can still have a charger installed, but you'll typically need permission from your landlord or freeholder/management company first. For flats and apartments, factors like shared parking and communal electrical supply also affect what's possible — we can talk you through the options.",
      },
      INSTALL_POSTCODE_FAQ,
    ],
  },
  {
    category: "Grants & Funding",
    items: [
      {
        question: "Am I eligible for an OZEV grant, and can you help me apply?",
        answer:
          "Eligibility depends on factors like your property type, parking arrangement, and whether you own or lease your vehicle. As an OZEV-accredited installer, we can check your eligibility and handle the grant application on your behalf, so you don't have to navigate the process yourself.",
        link: { label: "Check your OZEV grant eligibility", href: "/ozev-grants" },
      },
    ],
  },
  {
    category: "Business & Commercial",
    items: [
      {
        question:
          "Do you offer chargers and installation for businesses, not just homes?",
        answer:
          "Yes. We supply and install workplace and commercial chargers for offices, car parks, and fleet depots, and can advise on OZEV workplace charging scheme funding where applicable.",
      },
    ],
  },
  {
    category: "Returns & Refunds",
    items: [
      {
        question: "Can I return a product if I ordered the wrong item?",
        answer:
          "Yes, unused items in original packaging can be returned within 14 days. Contact our support team first to arrange the return.",
      },
      {
        question: "How long do refunds take?",
        answer:
          "We process refunds within 14 working days after we receive and inspect the returned item. You'll be notified by email once it's complete.",
      },
    ],
  },
  {
    category: "Warranty & Support",
    items: [
      {
        question: "Do your products come with a warranty?",
        answer:
          "Yes, all chargers come with a manufacturer warranty, typically 2–3 years depending on the model.",
      },
    ],
  },
];

// Shown on the residential chargers page.
export const residentialFaqCategories: FaqCategory[] = [
  {
    category: "Residential Chargers",
    items: [
      {
        question: "How much does it cost to install a home EV charger?",
        answer:
          "Most home installations cost £800–£1,300 total, including the charger. If you're eligible for the OZEV grant, you could get £500 or 75% off — whichever is lower. We check your eligibility and apply on your behalf during your free survey.",
      },
      {
        question: "Do I need a smart meter before getting a charger installed?",
        answer:
          "No. But you'll need one to access EV-specific tariffs, which can cut your overnight charging costs significantly. We can advise on the best tariffs for you.",
      },
      {
        question: "What makes an installation non-standard?",
        answer:
          "About 1 in 10 installations need extra work — usually if your fuse box isn't on an outside wall, your cable run exceeds 10 metres, or the cable needs burying. We'll flag this during your survey and give you a revised quote upfront. No hidden costs.",
      },
      {
        question: "Do I need to tell my home insurer?",
        answer: "Yes. It rarely affects your premium, but it keeps your policy accurate.",
      },
      {
        question: "Which charger is right for my home?",
        answer:
          "Most homes suit a 7kW single-phase charger, enough to fully charge most EVs overnight. If you have three-phase power, an 11kW or 22kW charger charges faster. We'll recommend the best fit during your survey.",
      },
      {
        question: "Will my electricity bill increase?",
        answer:
          "Yes, but charging at home still costs far less than petrol or diesel — especially on an off-peak tariff. We can help you compare options.",
      },
    ],
  },
  {
    category: "Installation & Process",
    items: [
      {
        question: "What does a standard installation include?",
        answer:
          "Up to 10 metres of cabling, an RCD and enclosure, surge protector, all fixings required, commissioning, and OZEV grant submission where eligible. Installed and tested by a NICEIC-certified engineer.",
      },
      {
        question: "What happens on installation day?",
        answer:
          "Our engineer installs, tests, and commissions your charger, shows you how to use it, and leaves everything clean and tidy. Takes around 3 hours for a standard install.",
      },
      {
        question: "Are your engineers qualified?",
        answer:
          "Yes — all installations are carried out by independently assessed, NICEIC-certified electricians. We never subcontract to unverified tradespeople.",
      },
      INSTALL_POSTCODE_FAQ,
    ],
  },
];

// Shown on the commercial chargers page.
export const commercialFaqCategories: FaqCategory[] = [
  {
    category: "Workplace & Commercial",
    items: [
      {
        question: "Can my business access grant funding for EV charger installation?",
        answer:
          "Yes. The OZEV Workplace Charging Scheme covers up to £500 per socket (up to 40 sockets) — up to £20,000 in funding. We handle the application for you.",
      },
      {
        question: "What size installation do you support for commercial sites?",
        answer:
          "Anything from a two-socket car park to a multi-bay charging hub. We run a free site assessment to design a solution that fits your site and budget.",
      },
      {
        question: "Can schools and public sector organisations apply for the WCS grant?",
        answer:
          "Yes — state-funded schools and public sector organisations are eligible. We have experience delivering these projects and can guide you through the process.",
      },
    ],
  },
];
