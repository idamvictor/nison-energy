"use client";

import { Building2, Car, CarFront, Home, House, KeyRound, Ruler, Warehouse, XCircle } from "lucide-react";

import { ChoiceTile, Note, Question } from "@/components/deals/deal-ui";

export type HomeAnswers = {
  owner?: "yes" | "rented";
  property?: "house" | "bungalow" | "flat";
  parking?: "driveway" | "garage" | "none";
  distance?: "under10" | "10to20" | "over20";
};

export const homeComplete = (h: HomeAnswers) => Boolean(h.owner && h.property && h.parking && h.distance);

export const HOME_LABELS = {
  owner: { yes: "Homeowner", rented: "Rented" },
  property: { house: "House", bungalow: "Bungalow", flat: "Flat" },
  parking: { driveway: "Driveway", garage: "Garage", none: "No off-street parking" },
  distance: { under10: "Under 10m", "10to20": "10–20m", over20: "Over 20m" },
} as const;

/** Step 02 — a few questions about the property; each answer reveals the next. */
export function HomeStep({ value, onChange }: { value: HomeAnswers; onChange: (next: HomeAnswers) => void }) {
  const set = <K extends keyof HomeAnswers>(key: K, v: HomeAnswers[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-[-0.025em] text-foreground sm:text-[30px]">
          Tell us about your home
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          A few quick questions so we can confirm a standard installation.
        </p>
      </div>

      <Question
        label="Do you own the home where the charger will be installed?"
        note={
          value.owner === "rented" && (
            <Note>No problem: we&apos;ll just need your landlord&apos;s written permission before installation day.</Note>
          )
        }
      >
        <ChoiceTile selected={value.owner === "yes"} onSelect={() => set("owner", "yes")} title="Yes" icon={<KeyRound className="size-4.5" />} />
        <ChoiceTile selected={value.owner === "rented"} onSelect={() => set("owner", "rented")} title="No, it's rented" icon={<Home className="size-4.5" />} />
      </Question>

      {value.owner && (
        <Question label="What type of property is it?">
          <ChoiceTile selected={value.property === "house"} onSelect={() => set("property", "house")} title="House" icon={<House className="size-4.5" />} />
          <ChoiceTile selected={value.property === "bungalow"} onSelect={() => set("property", "bungalow")} title="Bungalow" icon={<Warehouse className="size-4.5" />} />
          <ChoiceTile selected={value.property === "flat"} onSelect={() => set("property", "flat")} title="Flat" hint="With its own parking space" icon={<Building2 className="size-4.5" />} />
        </Question>
      )}

      {value.property && (
        <Question
          label="Where will you park to charge?"
          note={
            value.parking === "none" && (
              <Note tone="warn">
                Home chargers need off-street parking. Message us on WhatsApp and we&apos;ll talk you through your options.
              </Note>
            )
          }
        >
          <ChoiceTile selected={value.parking === "driveway"} onSelect={() => set("parking", "driveway")} title="Driveway" icon={<CarFront className="size-4.5" />} />
          <ChoiceTile selected={value.parking === "garage"} onSelect={() => set("parking", "garage")} title="Garage" icon={<Car className="size-4.5" />} />
          <ChoiceTile selected={value.parking === "none"} onSelect={() => set("parking", "none")} title="No off-street parking" icon={<XCircle className="size-4.5" />} />
        </Question>
      )}

      {value.parking && (
        <Question
          label="Roughly how far is the charger spot from your fuse board?"
          note={
            value.distance && value.distance !== "under10" && (
              <Note>Up to 10m of cable is included. Any extra is confirmed after your survey, before you pay anything more.</Note>
            )
          }
        >
          <ChoiceTile selected={value.distance === "under10"} onSelect={() => set("distance", "under10")} title="Under 10m" hint="Included as standard" icon={<Ruler className="size-4.5" />} />
          <ChoiceTile selected={value.distance === "10to20"} onSelect={() => set("distance", "10to20")} title="10–20m" icon={<Ruler className="size-4.5" />} />
          <ChoiceTile selected={value.distance === "over20"} onSelect={() => set("distance", "over20")} title="Over 20m" icon={<Ruler className="size-4.5" />} />
        </Question>
      )}
    </div>
  );
}
