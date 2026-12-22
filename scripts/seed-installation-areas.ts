/**
 * Seeds installation pricing by postcode from the client's installation-pricing.js
 * (December 2026): the local price (£420 inc VAT) and the covered districts.
 * Safe to re-run: areas are upserted by name, and the settings row is only
 * created when missing (an admin-edited price is never overwritten).
 *
 *   npx tsx scripts/seed-installation-areas.ts             # dry run
 *   npx tsx scripts/seed-installation-areas.ts --commit
 *
 * After seeding, edit everything in Admin ▸ Installation pricing.
 */
import "dotenv/config";

const COMMIT = process.argv.includes("--commit");

const AREAS: { name: string; note?: string; districts: string[] }[] = [
  {
    // Districts entirely, or almost entirely, inside the M25.
    name: "London and M25",
    note: "Districts entirely, or almost entirely, inside the M25.",
    districts: [
      // Central London. These districts carry a letter suffix.
      "EC1A", "EC1M", "EC1N", "EC1R", "EC1V", "EC1Y",
      "EC2A", "EC2M", "EC2N", "EC2R", "EC2V", "EC2Y",
      "EC3A", "EC3M", "EC3N", "EC3R", "EC3V",
      "EC4A", "EC4M", "EC4N", "EC4R", "EC4V", "EC4Y",
      "WC1A", "WC1B", "WC1E", "WC1H", "WC1N", "WC1R", "WC1V", "WC1X",
      "WC2A", "WC2B", "WC2E", "WC2H", "WC2N", "WC2R",
      "W1A", "W1B", "W1C", "W1D", "W1F", "W1G", "W1H", "W1J", "W1K", "W1S", "W1T", "W1U", "W1W",
      "SW1A", "SW1E", "SW1H", "SW1P", "SW1V", "SW1W", "SW1X", "SW1Y",

      // London postal districts
      "E1", "E1W", "E2", "E3", "E4", "E5", "E6", "E7", "E8", "E9", "E10",
      "E11", "E12", "E13", "E14", "E15", "E16", "E17", "E18", "E20",
      "N1", "N1C", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9", "N10", "N11",
      "N12", "N13", "N14", "N15", "N16", "N17", "N18", "N19", "N20", "N21", "N22",
      "NW1", "NW2", "NW3", "NW4", "NW5", "NW6", "NW7", "NW8", "NW9", "NW10", "NW11",
      "SE1", "SE2", "SE3", "SE4", "SE5", "SE6", "SE7", "SE8", "SE9", "SE10",
      "SE11", "SE12", "SE13", "SE14", "SE15", "SE16", "SE17", "SE18", "SE19", "SE20",
      "SE21", "SE22", "SE23", "SE24", "SE25", "SE26", "SE27", "SE28",
      "SW2", "SW3", "SW4", "SW5", "SW6", "SW7", "SW8", "SW9", "SW10", "SW11",
      "SW12", "SW13", "SW14", "SW15", "SW16", "SW17", "SW18", "SW19", "SW20",
      "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10", "W11", "W12", "W13", "W14",

      // Outer London and the home counties
      "BR1", "BR2", "BR3", "BR4", "BR5", "BR6", "BR7",
      "CR0", "CR2", "CR3", "CR4", "CR5", "CR6", "CR7", "CR8",
      "DA5", "DA6", "DA7", "DA8", "DA14", "DA15", "DA16", "DA17", "DA18",
      "EN1", "EN2", "EN3", "EN4", "EN5",
      "HA0", "HA1", "HA2", "HA3", "HA4", "HA5", "HA6", "HA7", "HA8", "HA9",
      "IG1", "IG2", "IG3", "IG4", "IG5", "IG6", "IG7", "IG8", "IG9", "IG10", "IG11",
      "KT1", "KT2", "KT3", "KT4", "KT5", "KT6", "KT7", "KT8", "KT9", "KT10",
      "KT12", "KT13", "KT17", "KT19", "KT21",
      "RM1", "RM2", "RM3", "RM5", "RM6", "RM7", "RM8", "RM9", "RM10", "RM11", "RM12", "RM13",
      "SM1", "SM2", "SM3", "SM4", "SM5", "SM6", "SM7",
      "TW1", "TW2", "TW3", "TW4", "TW5", "TW6", "TW7", "TW8", "TW9", "TW10",
      "TW11", "TW12", "TW13", "TW14", "TW15", "TW16", "TW17", "TW18",
      "UB1", "UB2", "UB3", "UB4", "UB5", "UB6", "UB7", "UB8", "UB9", "UB10", "UB11",
      "WD6", "WD7", "WD17", "WD18", "WD19", "WD23", "WD24", "WD25",
    ],
  },
  {
    // Districts the M25 cuts through, with roughly 10% or more of their area inside.
    name: "M25 border",
    note:
      "Districts the M25 cuts through, with roughly 10% or more of their area inside. The whole district gets the in-area rate, including the part beyond the motorway. Delete a code here if you would rather charge that district the standard rate. Left out because the M25 only clips their edge (under about 10% inside): CM13, CM14, EN7, GU23, RH2, RM20, SL3, SL9, TN13.",
    districts: [
      "AL2", // Bricket Wood, London Colney
      "BR8", // Swanley
      "CM16", // Epping, Theydon Bois
      "DA1", "DA2", // Dartford, Wilmington
      "EN6", "EN8", "EN9", // Potters Bar, Waltham Cross, Waltham Abbey
      "KT11", "KT14", "KT15", "KT16", "KT18", "KT20", "KT22", // Cobham, Byfleet, Addlestone, Chertsey, Epsom Downs, Tadworth, Leatherhead
      "RH1", "RH8", "RH9", // Merstham and Redhill, Oxted, Godstone
      "RM4", "RM14", "RM15", "RM19", // Havering-atte-Bower, Upminster, South Ockendon, Purfleet
      "SL0", // Iver
      "TN14", "TN16", // Cudham and Knockholt, Biggin Hill and Westerham
      "TW19", "TW20", // Stanwell and Wraysbury, Egham
      "WD3", "WD4", "WD5", // Rickmansworth, Kings Langley, Abbots Langley
    ],
  },
  { name: "Stevenage", districts: ["SG1", "SG2"] },
  { name: "Knebworth", note: "Optional: delete this area to exclude it.", districts: ["SG3"] },
  { name: "Hertford", districts: ["SG13", "SG14"] },
  { name: "Hatfield", districts: ["AL9", "AL10"] },
  {
    name: "St Albans and Harpenden",
    note: "Added December 2026. Delete to return this area to the standard rate.",
    districts: ["AL1", "AL3", "AL4", "AL5"],
  },
  {
    name: "Welwyn and Welwyn Garden City",
    note: "Added December 2026. Delete to return this area to the standard rate.",
    districts: ["AL6", "AL7", "AL8"],
  },
];

const LOCAL_PRICE = 420; // 350.00 + VAT

async function main() {
  const { prisma } = await import("../src/lib/db");
  const total = AREAS.reduce((n, a) => n + a.districts.length, 0);
  console.log(`${AREAS.length} areas, ${total} districts; local price £${LOCAL_PRICE}.`);
  if (!COMMIT) {
    console.log("Dry run — pass --commit to apply.");
    await prisma.$disconnect();
    return;
  }
  const existing = await prisma.installationPricing.findUnique({ where: { id: "default" } });
  if (!existing) {
    await prisma.installationPricing.create({ data: { id: "default", localPrice: LOCAL_PRICE, enabled: true } });
    console.log("Created settings row.");
  }
  for (const [i, area] of AREAS.entries()) {
    await prisma.installationArea.upsert({
      where: { name: area.name },
      create: { name: area.name, districts: area.districts, note: area.note ?? null, sortOrder: i + 1 },
      update: { districts: area.districts, note: area.note ?? null, sortOrder: i + 1 },
    });
  }
  console.log(`Upserted ${AREAS.length} areas.`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
