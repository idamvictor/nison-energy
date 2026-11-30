"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  Clock,
  FileText,
  Info,
  SquareCheckBig,
  X,
  Zap,
  Lock,
} from "lucide-react";

import { SiteHeader } from "@/components/shared/site-header";
import { TrustBar } from "@/components/shared/trust-bar";
import { SiteFooter } from "@/components/shared/site-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Reveal } from "@/components/shared/reveal";
import { SectionKicker } from "@/components/shared/section-kicker";
import { WorksRowsField, type WorkRow } from "@/components/grant-guide/works-rows-field";
import { ChargerPicker } from "@/components/grant-guide/charger-picker";
import type { ChargerGuideProps, ChargerSelection } from "@/lib/grant-guide/types";
import { DraftRestoredNotice, SignInRequiredDialog } from "@/components/grant-guide/sign-in-required-dialog";
import { useGuideDraft } from "@/components/grant-guide/use-guide-draft";
import { EligibilityPrompt } from "@/components/grant-guide/eligibility-prompt";
import { OnStreetIntakeForm } from "@/components/grant-guide/on-street-intake-form";
import { generateRentersQuotePdf } from "@/lib/pdf/renters-quote";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { OPENQUOTE_SURVEY_URL } from "@/lib/content/openquote";
import {
  ApplyButton,
  Callout,
  DocCard,
  DocGrid,
  DownloadLink,
  FeatureCard,
  FeatureCards,
  GuideStepCard,
  InstallerDetails,
  PortalSteps,
  StepLabel,
  StepNote,
} from "@/components/grant-guide/guide-steps";

// Fixed standard installation rate — not user-editable.
const LABOUR_COST = 415.83;

type Answers = { property: string | null; parking: string | null; ev: string | null };

const questions: { key: keyof Answers; label: string; options: { label: string; value: string }[] }[] = [
  {
    key: "property",
    label: "Property status",
    options: [
      { label: "Own a flat", value: "own-flat" },
      { label: "Own a house", value: "own-house" },
      { label: "Renting", value: "rent" },
    ],
  },
  {
    key: "parking",
    label: "Parking",
    options: [
      { label: "Off-street", value: "off" },
      { label: "On-street", value: "on" },
    ],
  },
  {
    key: "ev",
    label: "EV status",
    options: [
      { label: "Own an EV", value: "has" },
      { label: "Ordered / on order", value: "ordered" },
    ],
  },
];

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border-2 px-4 py-2 text-sm font-semibold transition-all",
        active
          ? "border-foreground bg-foreground text-background ring-3 ring-primary/35"
          : "border-foreground/25 bg-card text-foreground/80 shadow-xs hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm"
      )}
    >
      {label}
    </button>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** A quote reference stamped at submit time, e.g. NSE-12345678. */
const newQuoteReference = () => `NSE-${Date.now().toString().slice(-8)}`;

const QUOTE_ERROR = "We couldn't generate your quote — please try again, or message us on WhatsApp.";

type GuideDraftState = { answers: Answers; chargerSel: ChargerSelection | null; works: WorkRow[] };

export default function RentersFlatOwnersGuide({
  chargers,
  defaultCategory,
  initialCharger,
}: ChargerGuideProps) {
  const { data: session } = authClient.useSession();
  const [answers, setAnswers] = useState<Answers>({ property: null, parking: null, ev: null });
  const [chargerSel, setChargerSel] = useState<ChargerSelection | null>(initialCharger ?? null);
  const [chargerError, setChargerError] = useState(false);
  const [works, setWorks] = useState<WorkRow[]>([{ desc: "", cost: "" }]);
  const [quoteResult, setQuoteResult] = useState<{ netPayable: number; grant: number } | null>(null);
  const [showSignIn, setShowSignIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Bring the outcome into view — the button often sits at the bottom of the screen.
  const resultRef = useRef<HTMLDivElement & HTMLParagraphElement>(null);
  useEffect(() => {
    if (submitError) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [submitError]);
  // Survives the sign-in detour — see use-guide-draft.ts.
  const { formRef: draftFormRef, restored: draftRestored, saveDraft, clearDraft } = useGuideDraft<GuideDraftState>({
    key: "renters",
    autoSubmit: !!session,
    onRestore: (saved) => {
      setAnswers(saved.answers);
      setChargerSel(saved.chargerSel);
      setWorks(saved.works);
    },
  });

  const guideRef = useRef<HTMLDivElement>(null);

  const allAnswered = answers.property && answers.parking && answers.ev;
  const ineligible = answers.parking === "off" && answers.property === "own-house";
  const outcome = !allAnswered ? null : ineligible ? "fail" : answers.parking === "on" ? "warn" : "pass";

  useEffect(() => {
    if (outcome === "pass") {
      requestAnimationFrame(() =>
        guideRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      );
    }
  }, [outcome]);

  function handleAnswer(key: keyof Answers, value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }

  const selectedCharger = chargerSel
    ? chargers
        .find((c) => c.key === chargerSel.key)
        ?.variants.find((v) => v.id === chargerSel.variantId)
    : undefined;
  // Locked to the product's shop price, converted to ex VAT.
  const chargerCostNum = selectedCharger?.priceExVat ?? 0;
  const labourCostNum = LABOUR_COST;
  const worksCostNum = works.reduce((sum, w) => sum + (parseFloat(w.cost) || 0), 0);
  const previewSubtotal = chargerCostNum + labourCostNum + worksCostNum;
  const previewVat = previewSubtotal * 0.2;
  const previewTotal = previewSubtotal + previewVat;
  const previewGrant = Math.min(previewTotal * 0.75, 500);
  const previewNet = previewTotal - previewGrant;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <TrustBar />
      <main className="grant-guide flex-1">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
          <Reveal>
            <SectionKicker />
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-foreground sm:text-4xl">
              Do You Qualify For The £500 EV Chargepoint Grant?
            </h1>
            <p className="mt-3 text-muted-foreground">
              Answer three quick questions below. If you qualify, we&apos;ll
              walk you through applying for the Renters &amp; Flat Owners
              grant — with nothing charged until OZEV approves your
              application.
            </p>
          </Reveal>

          <Reveal>
            <h2 className="mt-12 mb-5 font-heading text-lg font-semibold text-foreground">
              <span className="mr-2 text-accent">01</span>
              Check Your Eligibility
            </h2>
            <Card className="border border-foreground/18 shadow-md">
              <CardContent className="flex flex-col gap-5">
                <EligibilityPrompt
                  selected={Object.values(answers).filter(Boolean).length}
                  total={questions.length}
                />
                {questions.map((question) => (
                  <div key={question.key}>
                    <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {question.label}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {question.options.map((option) => (
                        <Pill
                          key={option.value}
                          label={option.label}
                          active={answers[question.key] === option.value}
                          onClick={() => handleAnswer(question.key, option.value)}
                        />
                      ))}
                    </div>
                  </div>
                ))}

                {outcome === "fail" && (
                  <>
                    <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3.5 text-sm">
                      <X className="mt-0.5 size-4 shrink-0 text-destructive" />
                      <p className="text-foreground/80">
                        Standalone house owners with off-street parking
                        aren&apos;t eligible for this grant — only flat
                        owners and renters of any residential property
                        qualify. Professional installation is still available
                        without the grant.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="cta"
                        className="gap-1.5"
                        nativeButton={false}
                        render={<Link href="/checkout" />}
                      >
                        Return to the checkout to continue shopping →
                      </Button>
                    </div>
                  </>
                )}

                {outcome === "warn" && (
                  <>
                    <div className="flex flex-col gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3.5 text-sm">
                      <p className="text-foreground/80">
                        Likely eligible — but under the On-Street Parking
                        Grant, which requires local highways authority
                        consent for a cross-pavement solution before
                        applying.
                      </p>
                      <p className="text-foreground/80">
                        You&apos;ll need permission from your local council
                        to install a cross-pavement charging solution, where
                        the cable runs across the pavement between your home
                        and your on-street parking space. A council-approved
                        cross-pavement solution must be installed before a
                        grant application can be submitted. Once approved,
                        we&apos;ll initiate the chargepoint installation.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button nativeButton={false} render={<Link href="/ozev-grants" />}>
                        Check the requirements
                      </Button>
                    </div>
                  </>
                )}

                {outcome === "pass" && (
                  <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 px-4 py-3.5 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <p className="text-foreground/80">
                      Likely eligible for the Renters &amp; Flat Owners
                      grant. Follow the guide below — nothing is charged
                      until OZEV approves.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </Reveal>

          {outcome === "pass" && (
            <div ref={guideRef} className="mt-14 scroll-mt-24">
              <Reveal>
                <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3.5 text-sm">
                  <Zap className="mt-0.5 size-4 shrink-0 text-primary-ink" />
                  <p className="text-foreground/80">
                    <strong className="text-foreground">No payment is due today.</strong>{" "}
                    Your Fully Managed package (charger, installation, and
                    OZEV support) is only charged once OZEV has approved your
                    application.
                  </p>
                </div>
              </Reveal>

              <Reveal>
                <h2 className="mt-12 mb-5 font-heading text-lg font-semibold text-foreground">
                  <span className="mr-2 text-accent">02</span>
                  Your Step-by-Step Guide
                </h2>
              </Reveal>

              {/* Step 1 */}
              <Reveal>
                <Card className="mb-5 border border-foreground/18 shadow-md">
                  <CardContent>
                    <div className="mb-3 flex items-center gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground shadow-[0_0_0_4px] shadow-accent/15">
                        1
                      </span>
                      <p className="font-heading text-base font-semibold text-foreground">
                        Get Your Quote
                      </p>
                    </div>
                    <p className="text-sm text-foreground/80">
                      Complete the form below with your details and itemised costs or start with a{" "}
                      <a
                        href={OPENQUOTE_SURVEY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary-ink underline underline-offset-2"
                      >
                        free online home survey via OpenQuote
                      </a>{" "}
                      before generating your OZEV-compliant Renters &amp; Flat Owners grant quote.
                    </p>

                    <form
                      ref={draftFormRef}
                      className="mt-4 flex scroll-mt-28 flex-col gap-4 rounded-lg border border-border bg-secondary/40 p-4"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!selectedCharger) {
                          setChargerError(true);
                          document
                            .getElementById("charger-picker")
                            ?.scrollIntoView({ behavior: "smooth", block: "center" });
                          return;
                        }
                        if (!session) {
                          saveDraft({ answers, chargerSel, works });
                          setShowSignIn(true);
                          return;
                        }

                        setSubmitError(null);
                        setSubmitting(true);
                        try {
                          const data = new FormData(e.currentTarget);
                          const workItems = works
                            .filter((w) => w.desc || w.cost)
                            .map((w) => ({ desc: w.desc || "Additional works", cost: parseFloat(w.cost) || 0 }));

                          const reference = newQuoteReference();
                          const fullName = String(data.get("fullName") ?? "");
                          const input = {
                            reference,
                            fullName,
                            email: String(data.get("email") ?? ""),
                            phone: String(data.get("phone") ?? "") || undefined,
                            address: String(data.get("address") ?? ""),
                            chargerModel: selectedCharger.name,
                            chargerProductId: selectedCharger.id,
                            chargerCost: chargerCostNum,
                            labourCost: labourCostNum,
                            works: workItems,
                          };

                          const blob = await generateRentersQuotePdf(input);
                          const fileName = `OZEV-Quote-${fullName.replace(/\s+/g, "-")}.pdf`;

                          const body = new FormData();
                          body.append("scheme", "Renters");
                          body.append("reference", reference);
                          body.append("fileName", fileName);
                          body.append("file", blob, fileName);
                          body.append("input", JSON.stringify(input));
                          body.append("company_website", String(data.get("company_website") ?? ""));

                          const res = await fetch("/api/quotes", { method: "POST", body });
                          const resData = (await res.json()) as { error?: string };
                          if (!res.ok) {
                            setSubmitError(resData.error ?? "Something went wrong. Please try again.");
                            return;
                          }

                          // Self-serve — download immediately, same blob we uploaded.
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = fileName;
                          a.click();
                          URL.revokeObjectURL(url);

                          setQuoteResult({ netPayable: previewNet, grant: previewGrant });
                          clearDraft();
                        } catch (err) {
                          console.error("[quote]", err);
                          setSubmitError(QUOTE_ERROR);
                        } finally {
                          setSubmitting(false);
                        }
                      }}
                    >
                      {/* Honeypot — hidden from users, tempting to bots. */}
                      <input
                        type="text"
                        name="company_website"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden
                        className="absolute -left-[9999px] h-0 w-0 opacity-0"
                      />

                      {draftRestored && <DraftRestoredNotice />}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field label="Full name">
                          <Input name="fullName" required placeholder="Jane Doe" />
                        </Field>
                        <Field label="Email">
                          <Input name="email" required type="email" placeholder="jane@email.com" />
                        </Field>
                        <Field label="Phone">
                          <Input name="phone" type="tel" placeholder="07…" />
                        </Field>
                        <Field label="Installation address">
                          <Input name="address" placeholder="Street, city, postcode" />
                        </Field>
                        <div id="charger-picker" className="scroll-mt-28 sm:col-span-2">
                          <ChargerPicker
                            chargers={chargers}
                            defaultCategory={defaultCategory}
                            value={chargerSel}
                            onChange={(v) => {
                              setChargerSel(v);
                              setChargerError(false);
                            }}
                          />
                          {chargerError && (
                            <p className="mt-2 text-sm font-medium text-destructive">
                              Choose a charger to generate your quote.
                            </p>
                          )}
                        </div>
                        <Field
                          label="EV chargepoint unit cost (ex VAT)"
                          hint="Set from the charger you selected — prices match our shop."
                        >
                          <div className="relative">
                            <Input
                              type="text"
                              readOnly
                              value={selectedCharger ? `£${chargerCostNum.toFixed(2)}` : "Choose a charger first"}
                              className="cursor-not-allowed pr-9 opacity-80"
                            />
                            <Lock className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                          </div>
                        </Field>
                        <Field
                          label="Standard installation labour cost"
                          hint={`Fixed at £${LABOUR_COST.toFixed(2)} ex VAT (£${(LABOUR_COST * 1.2).toFixed(2)} inc VAT) — our standard installation rate.`}
                        >
                          <Input
                            type="text"
                            readOnly
                            value={`£${LABOUR_COST.toFixed(2)}`}
                            className="cursor-not-allowed opacity-75"
                          />
                        </Field>
                      </div>

                      <WorksRowsField rows={works} onChange={setWorks} />

                      <div className="rounded-lg border border-border bg-card p-4">
                        <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          Estimated cost summary
                        </p>
                        <div className="flex flex-col divide-y divide-border text-sm">
                          <div className="flex justify-between py-1.5">
                            <span className="text-foreground/80">Subtotal (ex. VAT)</span>
                            <span className="text-foreground">£{previewSubtotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-foreground/80">VAT (20%)</span>
                            <span className="text-foreground">£{previewVat.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between py-1.5 font-semibold">
                            <span className="text-foreground">Total (inc. VAT)</span>
                            <span className="text-foreground">£{previewTotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between py-1.5">
                            <span className="text-primary-ink">Less: OZEV grant (75% of total, capped at £500)</span>
                            <span className="text-primary-ink">− £{previewGrant.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between py-1.5 font-semibold">
                            <span className="text-foreground">Net payable</span>
                            <span className="text-foreground">£{previewNet.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        disabled={submitting}
                        variant="cta"
                        className="w-fit gap-1.5"
                      >
                        {submitting ? "Generating…" : "Generate My Quote →"}
                      </Button>

                      {submitError && (
                        <p ref={resultRef} tabIndex={-1} role="alert" className="text-sm font-medium text-destructive outline-none">
                          {submitError}
                        </p>
                      )}

                      {quoteResult && (
                        <div className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/5 px-3.5 py-3 text-sm text-foreground/80">
                          <Check className="mt-0.5 size-4 shrink-0 text-success" />
                          <p>
                            Your pre-filled quote has downloaded as a PDF,
                            and it&apos;s saved to your account —
                            find it anytime under Account → Quotes. Net
                            payable: £{quoteResult.netPayable.toFixed(2)}{" "}
                            (after a £{quoteResult.grant.toFixed(2)} grant
                            deduction). Keep this copy — you&apos;ll need it
                            for your grant application.
                          </p>
                        </div>
                      )}
                    </form>

                    <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-accent/30 bg-accent/5 px-3.5 py-3 text-xs text-foreground/80">
                      <span className="font-semibold text-accent">!</span>
                      <p>
                        Pick your charger carefully before you apply. If you
                        change your mind after submitting your grant
                        application, you&apos;ll need to restart the whole
                        process.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Reveal>

              {/* Step 2 */}
              <Reveal>
                <GuideStepCard n={2} title="Apply for Your Grant">
                  <div className="flex flex-col gap-2.5">
                    <StepLabel>Have these ready</StepLabel>
                    <DocGrid>
                      <DocCard title="Proof of address">Utility or council tax bill from the last 3 months</DocCard>
                      <DocCard title="Tenancy or ownership">Tenancy agreement (AST) or leasehold title</DocCard>
                      <DocCard title="Landlord consent" tag="renters only">
                        Written permission from your landlord or freeholder
                      </DocCard>
                      <DocCard title="Your Ocunio quote">Showing the grant deduction</DocCard>
                      <DocCard title="Vehicle evidence" wide>
                        V5C logbook, lease agreement or registration number. Car on order? Send the order form and a
                        photo of your off-street parking space.
                      </DocCard>
                    </DocGrid>
                  </div>

                  <Callout tone="info" icon={<Info />}>
                    Councils and housing associations may also ask for a business case. We&apos;ll help you put it
                    together.
                  </Callout>

                  <Callout tone="warn" icon={<Clock />}>
                    <strong>Apply early.</strong> Pre-approval usually takes about 10 working days but is slower right
                    now. We can&apos;t book your installation until your grant is approved.
                  </Callout>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <DownloadLink
                      href="/documents/landlord-consent-form.docx"
                      download="Landlord Consent Form - EV Chargepoint.docx"
                      label="Permission letter"
                      kind="Word"
                    />
                    <DownloadLink
                      href="/documents/ozev-grant-application-guide-single-household.pdf"
                      download="OZEV Grant Application Guide - Single Household.pdf"
                      label="OZEV Application Guide"
                      kind="PDF"
                    />
                  </div>

                  <div className="flex flex-col gap-2.5 border-t border-border pt-4.5">
                    <StepLabel>What the GOV.UK portal asks for</StepLabel>
                    <PortalSteps
                      items={[
                        {
                          title: "Your details",
                          detail: "name, address, phone and email (you'll need a Find a Grant account)",
                        },
                        {
                          title: "Your property",
                          detail: "tenant or flat owner, off-street parking, installation address",
                        },
                        { title: "Your installer", detail: "enter these exactly:", extra: <InstallerDetails /> },
                        { title: "Your documents", detail: "upload the items listed above" },
                      ]}
                    />
                  </div>

                  <ApplyButton href="https://find-government-grants.service.gov.uk/">
                    Apply for Your £500 Grant →
                  </ApplyButton>
                </GuideStepCard>
              </Reveal>

              {/* Step 3 */}
              <Reveal>
                <GuideStepCard n={3} title="After Your Grant Is Approved">
                  <FeatureCards>
                    <FeatureCard icon={<SquareCheckBig />} title="Site survey">
                      We send an{" "}
                      <a
                        href={OPENQUOTE_SURVEY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary-ink underline underline-offset-2"
                      >
                        OpenQuote
                      </a>{" "}
                      link so you can tell us about your property and any extra work.
                    </FeatureCard>
                    <FeatureCard icon={<FileText />} title="Final quote">
                      We confirm your installation cost and approved grant. The grant won&apos;t change.
                    </FeatureCard>
                    <FeatureCard icon={<CalendarDays />} title="Book your slot">
                      We invoice you to secure your installation date.
                    </FeatureCard>
                  </FeatureCards>
                  <StepNote>
                    Timings depend on how quickly OZEV approves grants, which is slower than usual right now.
                  </StepNote>
                </GuideStepCard>
              </Reveal>
            </div>
          )}

          {outcome === "warn" && (
            <div className="mt-14 scroll-mt-24">
              <Reveal>
                <h2 className="mt-2 mb-5 font-heading text-lg font-semibold text-foreground">
                  <span className="mr-2 text-accent">↳</span>
                  On-Street Parking Grant — Customer Intake
                </h2>
                <p className="mb-5 text-sm text-muted-foreground">
                  Tell us about your property, vehicle and parking so we can confirm
                  eligibility and get your quote moving. Contacting your local highways
                  authority for cross-pavement consent is your responsibility as the
                  applicant — each local highways authority has its own rules.
                </p>
                <OnStreetIntakeForm />
              </Reveal>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
      <SignInRequiredDialog open={showSignIn} onOpenChange={setShowSignIn} />
    </div>
  );
}
