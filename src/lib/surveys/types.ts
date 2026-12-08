// Virtual home survey — shared (client + server) definitions. Copy adapted from
// the old Ocunio/Nison home-survey form; photo examples in public/survey/examples.

export type SurveyStatus = "Draft" | "Submitted" | "NeedsPhotos" | "Approved";

export const SURVEY_STATUS_LABEL: Record<SurveyStatus, string> = {
  Draft: "In progress",
  Submitted: "Submitted",
  NeedsPhotos: "Needs photos",
  Approved: "Approved",
};

export const SURVEY_STEPS = ["Details", "Charger", "Parking", "Cable run", "Photos", "MPAN & address", "Review"] as const;

export type Parking = "off-street" | "on-street" | "flat";
export type CableRun = "up10" | "10to20" | "over20";

export const PARKING_OPTIONS: { key: Parking; title: string; body: string; eligible: boolean; image: string }[] = [
  {
    key: "off-street",
    title: "Off-street parking",
    body: "A driveway or parking space on private land you own or rent.",
    eligible: true,
    image: "/survey/examples/off-street.jpg",
  },
  {
    key: "on-street",
    title: "On-street parking",
    body: "Adequate on-street parking outside the property, with local authority permission.",
    eligible: true,
    image: "/survey/examples/on-street.jpg",
  },
  {
    key: "flat",
    title: "Apartment building",
    body: "Occupants of apartment buildings aren't eligible for the renters & flat owners grant.",
    eligible: false,
    image: "/survey/examples/not-eligible.jpg",
  },
];

/** Same bands and wording as the /deals "Your home" step (client copy). */
export const CABLE_OPTIONS: { key: CableRun; label: string; included: boolean; note: string }[] = [
  { key: "up10", label: "Up to 10m", included: true, note: "Included in a standard installation" },
  { key: "10to20", label: "10 to 20m", included: false, note: "Additional cost may apply" },
  { key: "over20", label: "Over 20m", included: false, note: "Additional cost may apply" },
];

export type PhotoKind = "consumer-unit" | "meter" | "gas-bond" | "water-bond" | "parking" | "sketch" | "additional";

export type PhotoRequest = {
  kind: PhotoKind;
  title: string;
  instruction: string;
  example?: string;
  exampleAlt?: string;
  /** Can hold several photos (e.g. more than one consumer unit). */
  multiple: boolean;
  required: boolean;
};

/** The photo checklist; the parking card's copy follows the parking answer. */
export function photoRequests(parking: Parking | null | undefined): PhotoRequest[] {
  const onStreet = parking === "on-street";
  return [
    {
      kind: "consumer-unit",
      title: "Consumer unit / fuse board",
      instruction: "Take the photo with the consumer unit cover open. If you have more than one consumer unit, please upload photos of each.",
      example: "/survey/examples/consumer-unit.jpg",
      exampleAlt: "Example: a consumer unit with the cover open",
      multiple: true,
      required: true,
    },
    {
      kind: "meter",
      title: "Electric meter & mains fuse",
      instruction: "Please include both the electricity meter and the main incoming fuse (cut-out) in the same photo.",
      example: "/survey/examples/meter.jpg",
      exampleAlt: "Example: an electric meter with the mains fuse below it",
      multiple: true,
      required: true,
    },
    {
      kind: "gas-bond",
      title: "Gas meter earth bond",
      instruction: "Photograph your gas meter, ensuring the earth bonding connection (green-and-yellow cable) clamped to the gas pipe is clearly visible.",
      example: "/survey/examples/gas-bond.jpg",
      exampleAlt: "Example: a green and yellow earth cable clamped to a gas pipe",
      multiple: true,
      required: true,
    },
    {
      kind: "water-bond",
      title: "Water earth bond",
      instruction: "Photograph your water stopcock, ensuring the earth bonding connection (green-and-yellow cable) clamped to the water pipe is clearly visible.",
      example: "/survey/examples/water-bond.jpg",
      exampleAlt: "Example: an earth clamp on the water pipe by the stop cock",
      multiple: true,
      required: true,
    },
    {
      kind: "parking",
      title: onStreet ? "Property, on-street parking & charger spot" : "Off-road parking & charger spot",
      instruction: onStreet
        ? "Photograph your property and the on-street parking space, clearly showing where you would like the EV charger installed."
        : "Photograph your driveway or parking space, clearly showing where you would like the EV charger installed.",
      example: onStreet ? "/survey/examples/on-street.jpg" : "/survey/examples/off-street.jpg",
      exampleAlt: onStreet ? "Example: on-street parking next to a house" : "Example: a private driveway at the front of a house",
      multiple: true,
      required: true,
    },
    {
      kind: "sketch",
      title: "Sketch your property from above",
      instruction:
        "Draw a simple box for the house, then mark the front door, fuse board, meter and where you'd like the charger outside. Add rough distances if you can. Pen and paper is fine.",
      example: "/survey/examples/sketch.svg",
      exampleAlt: "Example: a hand-drawn plan of a house showing the fuse board, meter, front door and charger spot about 8m away",
      multiple: true,
      required: false,
    },
    {
      kind: "additional",
      title: "Anything else (optional)",
      instruction: "Please upload any additional photos or a simple sketch showing the proposed cable route.",
      multiple: true,
      required: false,
    },
  ];
}

export const PHOTO_KINDS: PhotoKind[] = ["consumer-unit", "meter", "gas-bond", "water-bond", "parking", "sketch", "additional"];
export const MAX_PHOTOS_PER_KIND = 8;
export const MAX_PHOTOS_PER_SURVEY = 40;

/** Required photo kinds still missing (gas excused when there's no gas supply). */
export function missingPhotoKinds(photos: { kind: string; flagged?: boolean }[], noGas: boolean): PhotoKind[] {
  return photoRequests(null)
    .filter((r) => r.required && !(r.kind === "gas-bond" && noGas))
    .filter((r) => !photos.some((p) => p.kind === r.kind && !p.flagged))
    .map((r) => r.kind);
}

/** 13-digit MPAN (spaces allowed). */
export const isValidMpan = (v: string) => /^\d{13}$/.test(v.replace(/\s/g, ""));
/** "12 3456 7890 123" */
export const formatMpan = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 13);
  return [d.slice(0, 2), d.slice(2, 6), d.slice(6, 10), d.slice(10, 13)].filter(Boolean).join(" ");
};

/** What the client sees of a survey (no token hash, no S3 keys). */
export type SurveyPhotoView = { id: string; kind: PhotoKind; flagged: boolean; url: string };

export type SurveyView = {
  status: SurveyStatus;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  orderRef: string;
  charger: string;
  chargerProductId: string;
  parking: Parking | "";
  cableRun: CableRun | "";
  noGas: boolean;
  mpan: string;
  postcode: string;
  address: string;
  addressLine2: string;
  city: string;
  notes: string;
  reviewNote: string;
  photos: SurveyPhotoView[];
};

/** Fields the customer can auto-save. */
export type SurveyPatch = Partial<
  Pick<
    SurveyView,
    | "firstName"
    | "lastName"
    | "phone"
    | "orderRef"
    | "charger"
    | "chargerProductId"
    | "parking"
    | "cableRun"
    | "noGas"
    | "mpan"
    | "postcode"
    | "address"
    | "addressLine2"
    | "city"
    | "notes"
  >
>;

export const SURVEY_TOKEN_KEY = "ocunio-survey";
export const surveyResumePath = (token: string) => `/virtual-survey/r/${token}`;
