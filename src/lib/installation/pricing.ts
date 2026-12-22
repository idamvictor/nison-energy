// Installation price by postcode. Safe on client and server: the browser uses
// it to show the price, the server (priceCart) to charge it. Ported from the
// client's installation-pricing.js; the coverage itself lives in the DB
// (Admin ▸ Installation pricing) and arrives here as an InstallPricingConfig.

/** The public pricing config: what /api/installation-pricing returns. */
export type InstallPricingConfig = {
  enabled: boolean;
  /** GBP inc VAT per charger installed in a local district. */
  localPrice: number;
  areas: { name: string; districts: string[] }[];
};

export type ParsedPostcode = { outward: string; formatted: string } | { error: string };

export type InstallQuote = {
  /** GBP inc VAT per charger. */
  fee: number;
  local: boolean;
  /** Area name when local, e.g. "Stevenage". */
  area: string | null;
  /** Formatted postcode, or null when missing/invalid. */
  postcode: string | null;
};

// Every UK postcode area (the leading letters), used to reject codes such as "ZZ1 1AA".
// Jersey (JE), Guernsey (GY) and the Isle of Man (IM) are left out: they are not in the UK.
export const UK_AREAS = new Set(
  (
    "AB AL B BA BB BD BH BL BN BR BS BT CA CB CF CH CM CO CR CT CV CW DA DD DE DG DH DL DN DT DY " +
    "E EC EH EN EX FK FY G GL GU HA HD HG HP HR HS HU HX IG IP IV KA KT KW KY L LA LD LE LL LN LS LU " +
    "M ME MK ML N NE NG NN NP NR NW OL OX PA PE PH PL PO PR RG RH RM S SA SE SG SK SL SM SN SO SP SR SS ST SW SY " +
    "TA TD TF TN TQ TR TS TW UB W WA WC WD WF WN WR WS WV YO ZE"
  ).split(" "),
);

/** An outward code (district), e.g. SG1, SW1A, EC1V. */
export const OUTWARD_RE = /^[A-Z]{1,2}[0-9][A-Z0-9]?$/;

// The second half of a postcode is always three characters, which is what splits
// "SG11AB" correctly into SG1 + 1AB.
const FULL = /^([A-Z]{1,2}[0-9][A-Z0-9]?)([0-9][ABD-HJLNP-UW-Z]{2})$/;

/** True for a well-formed outward code in a real UK postcode area. */
export function isUkDistrict(code: string): boolean {
  return OUTWARD_RE.test(code) && UK_AREAS.has(code.match(/^[A-Z]+/)![0]);
}

type Index = { config: InstallPricingConfig; areaOf: Map<string, string> };
let cached: Index | null = null;

function indexOf(config: InstallPricingConfig): Index {
  if (cached?.config === config) return cached;
  const areaOf = new Map<string, string>();
  for (const area of config.areas) for (const d of area.districts) if (!areaOf.has(d)) areaOf.set(d, area.name);
  cached = { config, areaOf };
  return cached;
}

/** Returns { outward, formatted }, or { error } with a message for the customer. */
export function parseInstallPostcode(value: string | null | undefined, config?: InstallPricingConfig): ParsedPostcode {
  const code = String(value || "").toUpperCase().replace(/\s+/g, "");
  if (!code) return { error: "Enter a postcode, for example SG1 1AB." };
  const match = code.match(FULL);
  if (!match || !UK_AREAS.has(match[1].match(/^[A-Z]+/)![0])) {
    return { error: "Check the postcode. It should look like SG1 1AB." };
  }
  // SW1, W1, EC1 and similar always carry a letter, as in SW1A.
  if (config) {
    const { areaOf } = indexOf(config);
    const outward = match[1];
    if (
      !areaOf.has(outward) &&
      /[0-9]$/.test(outward) &&
      [...areaOf.keys()].some((d) => d.length === outward.length + 1 && d.startsWith(outward) && /[A-Z]$/.test(d))
    ) {
      return { error: `Check the postcode. ${outward} needs a letter after it, as in ${outward}A.` };
    }
  }
  return { outward: match[1], formatted: `${match[1]} ${match[2]}` };
}

/**
 * The installation fee for one charger: its standard fee, or the local price
 * when the postcode is in a covered district. Never more than the standard fee.
 */
export function quoteInstallation(
  standardFee: number,
  postcode: string | null | undefined,
  config: InstallPricingConfig | null | undefined,
): InstallQuote {
  if (!config) {
    const parsed = parseInstallPostcode(postcode);
    return { fee: standardFee, local: false, area: null, postcode: "error" in parsed ? null : parsed.formatted };
  }
  const parsed = parseInstallPostcode(postcode, config);
  if ("error" in parsed) return { fee: standardFee, local: false, area: null, postcode: null };
  const area = config.enabled ? (indexOf(config).areaOf.get(parsed.outward) ?? null) : null;
  const local = area != null && config.localPrice < standardFee;
  return {
    fee: local ? config.localPrice : standardFee,
    local,
    area: local ? area : null,
    postcode: parsed.formatted,
  };
}

/** Splits a "SG1, SG2 sg3" textarea into upper-case, de-duplicated codes. */
export function splitDistricts(text: string): string[] {
  return [...new Set(text.toUpperCase().split(/[\s,;]+/).filter(Boolean))];
}
