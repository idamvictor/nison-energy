"use client";

import Link from "next/link";
import { CarFront, Home, KeyRound, Ruler, SquareParking, TrafficCone } from "lucide-react";

import { ChoiceTile, Note, Question } from "@/components/deals/deal-ui";
import type { HomeAnswers } from "@/lib/deals/home";

// Copy is the client's (deal "Your home" doc, questions 1–3 of 3), word for word.

const GRANT_GUIDE = "/ozev-grant-guide";

function GrantLink() {
  return (
    <Link href={GRANT_GUIDE} className="font-semibold text-primary-ink underline underline-offset-2 hover:text-foreground">
      click here to learn more and apply
    </Link>
  );
}

/** Step 03 — three questions about the property; each answer reveals the next. */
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
        eyebrow="Question 1 of 3"
        label="First, let’s check your property setup"
        note={
          value.owner === "rented" && (
            <Note tone="good">
              <strong className="block font-semibold text-foreground">
                Good news: Renters &amp; flat owners may qualify for up to £500 off via the UK OZEV EV chargepoint grant
              </strong>
              <span className="mt-1.5 block">
                If you are interested in applying for the OZEV grant, <GrantLink />. Otherwise, click Proceed to continue.
              </span>
            </Note>
          )
        }
      >
        <ChoiceTile selected={value.owner === "yes"} onSelect={() => set("owner", "yes")} title="I own my home" icon={<KeyRound className="size-4.5" />} />
        <ChoiceTile
          selected={value.owner === "rented"}
          onSelect={() => set("owner", "rented")}
          title="I rent or live in a flat"
          icon={<Home className="size-4.5" />}
        />
      </Question>

      {value.owner && (
        <Question
          eyebrow="Question 2 of 3"
          label="Where will your EV park while charging?"
          description="Standard installation includes up to 10 metres of cabling from your consumer unit."
          columns={3}
          note={
            value.parking === "onstreet" && (
              <Note tone="good">
                You&apos;ll need permission from your local council to install a cross-pavement charging solution, where the
                cable runs across the pavement between your home and your on-street parking space. If you are interested in
                applying for the OZEV grant, <GrantLink />.
              </Note>
            )
          }
        >
          <ChoiceTile
            selected={value.parking === "driveway"}
            onSelect={() => set("parking", "driveway")}
            title="Private driveway or garage"
            icon={<CarFront className="size-4.5" />}
          />
          <ChoiceTile
            selected={value.parking === "bay"}
            onSelect={() => set("parking", "bay")}
            title="Allocated parking bay"
            icon={<SquareParking className="size-4.5" />}
          />
          <ChoiceTile
            selected={value.parking === "onstreet"}
            onSelect={() => set("parking", "onstreet")}
            title="On-street / pavement crossing"
            icon={<TrafficCone className="size-4.5" />}
          />
        </Question>
      )}

      {value.parking && (
        <Question
          eyebrow="Question 3 of 3"
          label="How far is the charger from your fuse box?"
          description={
            <>
              <span>
                Your standard installation includes up to 10 metres of cable. Any additional cable requirements will be
                assessed following your digital survey.
              </span>
              <span className="font-medium text-foreground/80">Tick the applicable length</span>
            </>
          }
          columns={3}
          note={
            value.distance &&
            value.distance !== "under10" && (
              <Note tone="good">
                Your standard installation includes up to 10 metres of cable. If your installation requires a cable run of
                between 10 and 20 metres, any additional costs will be confirmed following review of your digital survey.
              </Note>
            )
          }
        >
          <ChoiceTile
            selected={value.distance === "under10"}
            onSelect={() => set("distance", "under10")}
            title="Up to 10m"
            hint="Included in a standard installation"
            icon={<Ruler className="size-4.5" />}
          />
          <ChoiceTile
            selected={value.distance === "10to20"}
            onSelect={() => set("distance", "10to20")}
            title="10 to 20m"
            hint="Additional cost may apply"
            icon={<Ruler className="size-4.5" />}
          />
          <ChoiceTile
            selected={value.distance === "over20"}
            onSelect={() => set("distance", "over20")}
            title="Over 20m"
            hint="Additional cost may apply"
            icon={<Ruler className="size-4.5" />}
          />
        </Question>
      )}
    </div>
  );
}
