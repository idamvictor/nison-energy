// "Your home" answers for the deal flow — shared by the client step and the
// server action that saves the lead (so values are validated server-side).

export const HOME_LABELS = {
  owner: { yes: "I own my home", rented: "I rent or live in a flat" },
  parking: { driveway: "Private driveway or garage", bay: "Allocated parking bay", onstreet: "On-street / pavement crossing" },
  distance: { under10: "Up to 10m", "10to20": "10 to 20m", over20: "Over 20m" },
} as const;

type Labels = typeof HOME_LABELS;

export type HomeAnswers = { [K in keyof Labels]?: keyof Labels[K] };

/** All three questions answered (on-street is allowed — it shows the council note). */
export const homeComplete = (h: HomeAnswers) => Boolean(h.owner && h.parking && h.distance);

/** Keeps only known answers (server-side guard against tampered input). */
export function cleanHomeAnswers(input: unknown): HomeAnswers {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const key of Object.keys(HOME_LABELS) as (keyof Labels)[]) {
    const value = raw[key];
    if (typeof value === "string" && value in HOME_LABELS[key]) out[key] = value;
  }
  return out as HomeAnswers;
}

/** "Homeowner: I own my home · Parking: … · …" for the lead notes. */
export function describeHome(h: HomeAnswers): string {
  const parts: string[] = [];
  if (h.owner) parts.push(`Homeowner: ${HOME_LABELS.owner[h.owner]}`);
  if (h.parking) parts.push(`Parking: ${HOME_LABELS.parking[h.parking]}`);
  if (h.distance) parts.push(`Distance to fuse board: ${HOME_LABELS.distance[h.distance]}`);
  return parts.join(" · ");
}
