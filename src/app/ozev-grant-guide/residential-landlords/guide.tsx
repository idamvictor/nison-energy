"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  FileText,
  Mail,
  SquareCheckBig,
  X,
} from "lucide-react";

import { SiteHeader } from "@/components/shared/site-header";
import { TrustBar } from "@/components/shared/trust-bar";
import { SiteFooter } from "@/components/shared/site-footer";
import {
  ApplyButton,
  Callout,
  DocCard,
  DocGrid,
  DocListCard,
  DownloadLink,
  FeatureCard,
  FeatureCards,
  GuideStepCard,
  InstallerDetails,
  PortalSteps,
  StepLabel,
  StepNote,
} from "@/components/grant-guide/guide-steps";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Reveal } from "@/components/shared/reveal";
import { SectionKicker } from "@/components/shared/section-kicker";
import { WorksRowsField, type WorkRow } from "@/components/grant-guide/works-rows-field";
import {
  ChargerLinesField,
  chargerSummary,
  emptyChargerLine,
  pricedChargerLines,
  type ChargerLine,
} from "@/components/grant-guide/charger-lines-field";
import type { ChargerGuideProps, ChargerSelection } from "@/lib/grant-guide/types";
import { DraftRestoredNotice, SignInRequiredDialog } from "@/components/grant-guide/sign-in-required-dialog";
import { useGuideDraft } from "@/components/grant-guide/use-guide-draft";
import { EligibilityPrompt } from "@/components/grant-guide/eligibility-prompt";
import { generateLandlordQuotePdf } from "@/lib/pdf/landlord-quote";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { OPENQUOTE_SURVEY_URL } from "@/lib/content/openquote";

type Answers = { installType: string | null; parking: string | null; registered: string | null };

const questions: { key: keyof Answers; label: string; options: { label: string; value: string }[] }[] = [
  {
    key: "installType",
    label: "Installation type",
    options: [
      { label: "Individual rental house/flat", value: "single" },
      { label: "Multi-unit / block of flats", value: "multi" },
    ],
  },
  {
    key: "parking",
    label: "Parking for tenants",
    options: [
      { label: "Private off-street or designated communal bays", value: "yes" },
      { label: "No qualifying parking", value: "no" },
    ],
  },
  {
    key: "registered",
    label: "Do you have a Companies House Reg No or VAT No?",
    options: [
      { label: "Yes", value: "yes" },
      { label: "No", value: "no" },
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

const cardClass = "border border-foreground/18 shadow-md";

const QUOTE_ERROR = "We couldn't generate your quote — please try again, or message us on WhatsApp.";

type GuideDraftState = { answers: Answers; lines?: ChargerLine[]; chargerSel?: ChargerSelection | null; installType: string; chargepoints?: string; sockets: string; labourCost: string; works: WorkRow[] };

export default function ResidentialLandlordsGuide({
  chargers,
  defaultCategory,
  initialCharger,
}: ChargerGuideProps) {
  const { data: session } = authClient.useSession();
  const [answers, setAnswers] = useState<Answers>({ installType: null, parking: null, registered: null });
  const [lines, setLines] = useState<ChargerLine[]>([emptyChargerLine(initialCharger ?? null)]);
  const [chargerError, setChargerError] = useState(false);
  const [installType, setInstallType] = useState("Single Tenancy Rental");
  const [sockets, setSockets] = useState("");
  const [labourCost, setLabourCost] = useState("");
  const [works, setWorks] = useState<WorkRow[]>([{ desc: "", cost: "" }]);
  const [submitted, setSubmitted] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Bring the outcome into view — the button often sits at the bottom of the screen.
  const resultRef = useRef<HTMLDivElement & HTMLParagraphElement>(null);
  useEffect(() => {
    if (submitted || submitError) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      resultRef.current?.focus({ preventScroll: true });
    }
  }, [submitted, submitError]);
  // Survives the sign-in detour — see use-guide-draft.ts.
  const { formRef: draftFormRef, restored: draftRestored, saveDraft, clearDraft } = useGuideDraft<GuideDraftState>({
    key: "landlords",
    autoSubmit: !!session,
    onRestore: (saved) => {
      setAnswers(saved.answers);
      setLines(saved.lines ?? [{ sel: saved.chargerSel ?? null, qty: saved.chargepoints || "1" }]);
      setInstallType(saved.installType);
      setSockets(saved.sockets);
      setLabourCost(saved.labourCost);
      setWorks(saved.works);
    },
  });

  const guideRef = useRef<HTMLDivElement>(null);

  const allAnswered = answers.installType && answers.parking && answers.registered;
  const outcome = !allAnswered
    ? null
    : answers.parking === "no"
      ? "fail"
      : answers.registered === "no"
        ? "warn"
        : "pass";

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

  const socketsNum = parseInt(sockets, 10) || 1;
  // Each charger line is locked to the product's shop price (ex VAT).
  const chargerItems = pricedChargerLines(chargers, lines);
  const chargepointsNum = chargerItems.reduce((n, c) => n + c.qty, 0);
  const labourCostNum = parseFloat(labourCost) || 0;
  const worksCostNum = works.reduce((sum, w) => sum + (parseFloat(w.cost) || 0), 0);
  const chargerTotal = chargerItems.reduce((sum, c) => sum + c.unitCost * c.qty, 0);
  const previewSubtotal = chargerTotal + labourCostNum + worksCostNum;
  const previewVat = previewSubtotal * 0.2;
  const previewTotal = previewSubtotal + previewVat;
  const previewGrantCap = 500 * socketsNum;
  const previewGrant = Math.min(previewTotal * 0.75, previewGrantCap);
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
              Your Rental Property Could Be Eligible For Up To £500 Per
              Socket In EV Grant Funding.
            </h1>
            <p className="mt-3 text-muted-foreground">
              Answer three quick questions below. If you qualify, we&apos;ll
              walk you through applying for the EV Chargepoint Grant for
              Residential Landlords — with nothing charged until OZEV
              approves your application.
            </p>
          </Reveal>

          <Reveal>
            <Card className={cn("mt-6", cardClass)}>
              <CardContent>
                <p className="mb-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Grant Value &amp; Annual Caps
                </p>
                <ul className="flex flex-col gap-2">
                  <li className="flex items-start gap-2 text-sm text-foreground/80">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>
                      <strong className="text-foreground">Contribution Rate:</strong>{" "}
                      Covers up to 75% of the eligible purchase and
                      installation costs.
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-foreground/80">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>
                      <strong className="text-foreground">Cap Per Socket:</strong>{" "}
                      Capped at £500 per socket.
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-foreground/80">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>
                      <strong className="text-foreground">Annual Allocation:</strong>{" "}
                      Eligible landlords can claim up to 200 grant sockets
                      per financial year — across multiple properties or
                      concentrated in a single multi-unit development.
                    </span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-foreground/80">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>
                      <strong className="text-foreground">Common Ownership Limit:</strong>{" "}
                      If your organisation is part of a wider group (linked
                      entities, shared directorships, or parent/holding
                      companies), the 200-socket limit applies to the
                      entire group combined, not per company.
                    </span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal>
            <h2 className="mt-12 mb-5 font-heading text-lg font-semibold text-foreground">
              <span className="mr-2 text-accent">01</span>
              Check Your Eligibility
            </h2>
            <Card className={cardClass}>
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
                        This scheme requires sockets to serve private,
                        designated off-street residential bays or dedicated
                        communal tenant parking — without that, this
                        property isn&apos;t eligible for the landlord grant.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="cta"
                        className="gap-1.5"
                        nativeButton={false}
                        render={<Link href="/checkout" />}
                      >
                        Return to checkout to continue shopping →
                      </Button>
                    </div>
                  </>
                )}

                {outcome === "warn" && (
                  <>
                    <div className="flex items-start gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3.5 text-sm">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent" />
                      <p className="text-foreground/80">
                        You&apos;ll need a Companies House Reg No or VAT No
                        before you can apply — the portal requires this to
                        verify your entity. Get that in place first, then
                        come back to apply.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        variant="cta"
                        className="gap-1.5"
                        nativeButton={false}
                        render={<Link href="/checkout" />}
                      >
                        Return to checkout to continue shopping →
                      </Button>
                    </div>
                  </>
                )}

                {outcome === "pass" && (
                  <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 px-4 py-3.5 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <p className="text-foreground/80">
                      Likely eligible for the Residential Landlord grant.
                      Follow the guide below — nothing is charged until OZEV
                      approves.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </Reveal>

          {outcome === "pass" && (
            <div ref={guideRef} className="mt-14 scroll-mt-24">
              <Reveal>
                <h2 className="mb-5 font-heading text-lg font-semibold text-foreground">
                  <span className="mr-2 text-accent">02</span>
                  Your Step-by-Step Guide
                </h2>
              </Reveal>

              {/* Step 1 */}
              <Reveal>
                <Card className={cn("mb-5", cardClass)}>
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
                      Complete the form below with your business, site, and itemised costs, or start with a{" "}
                      <a
                        href={OPENQUOTE_SURVEY_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary-ink underline underline-offset-2"
                      >
                        free online home survey via OpenQuote
                      </a>{" "}
                      before generating your OZEV-compliant Residential Landlord grant quote.
                    </p>

                    <form
                      ref={draftFormRef}
                      className="mt-4 flex scroll-mt-28 flex-col gap-4 rounded-lg border border-border bg-secondary/40 p-4"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (chargerItems.length === 0) {
                          setChargerError(true);
                          document
                            .getElementById("charger-picker")
                            ?.scrollIntoView({ behavior: "smooth", block: "center" });
                          return;
                        }
                        if (!session) {
                          saveDraft({ answers, lines, installType, sockets, labourCost, works });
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

                          const reference = `NSE-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
                          const vatDigits = String(data.get("vatNo") ?? "").trim();
                          const businessName = String(data.get("business") ?? "");
                          const contactName = String(data.get("contactName") ?? "");
                          const input = {
                            reference,
                            contactName,
                            email: String(data.get("email") ?? ""),
                            phone: String(data.get("phone") ?? "") || undefined,
                            businessName,
                            regNumber: String(data.get("regNo") ?? "") || undefined,
                            vatNumber: vatDigits ? `GB${vatDigits}` : undefined,
                            siteAddress: String(data.get("site") ?? ""),
                            installType,
                            chargepoints: chargepointsNum,
                            sockets: socketsNum,
                            chargers: chargerItems.map(({ model, unitCost, qty }) => ({ model, unitCost, qty })),
                            labourCost: labourCostNum,
                            works: workItems,
                          };

                          const blob = await generateLandlordQuotePdf(input);
                          const fileName = `OZEV-Landlord-Quote-${(businessName || contactName).replace(/\s+/g, "-")}.pdf`;

                          const body = new FormData();
                          body.append("scheme", "ResidentialLandlords");
                          body.append("reference", reference);
                          body.append("fileName", fileName);
                          body.append("file", blob, fileName);
                          // Plus readable one-liners for the admin quote view.
                          body.append(
                            "input",
                            JSON.stringify({
                              ...input,
                              chargerModel: chargerSummary(chargerItems),
                              chargerProductIds: chargerItems.map((c) => c.productId).join(", "),
                            }),
                          );
                          body.append("company_website", String(data.get("company_website") ?? ""));

                          const res = await fetch("/api/quotes", { method: "POST", body });
                          const resData = (await res.json()) as { error?: string };
                          if (!res.ok) {
                            setSubmitError(resData.error ?? "Something went wrong. Please try again.");
                            return;
                          }

                          // Needs admin review before it can be downloaded.
                          setSubmitted(true);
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
                        <Field label="Contact name">
                          <Input name="contactName" required placeholder="Jane Doe" />
                        </Field>
                        <Field label="Email">
                          <Input name="email" required type="email" placeholder="jane@email.com" />
                        </Field>
                        <Field label="Phone">
                          <Input name="phone" type="tel" placeholder="07…" />
                        </Field>
                        <Field label="Business / organisation name">
                          <Input name="business" placeholder="e.g. Woodgreen Property Ltd" />
                        </Field>
                        <Field label="Companies House Registration No.">
                          <Input name="regNo" placeholder="e.g. 12345678" />
                        </Field>
                        <Field label="VAT No.">
                          <div className="flex items-stretch">
                            <span className="flex items-center rounded-l-lg border border-r-0 border-input bg-muted px-2.5 text-sm text-muted-foreground">
                              GB
                            </span>
                            <Input name="vatNo" className="rounded-l-none" placeholder="123456789" />
                          </div>
                        </Field>
                        <Field label="Installation site address">
                          <Input name="site" placeholder="e.g. Woodgreen Court, Block A, Woodgreen Road, London" />
                        </Field>
                        <Field label="Installation type">
                          <Select value={installType} onValueChange={(v) => setInstallType(v ?? installType)}>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Single Tenancy Rental">Single Tenancy Rental</SelectItem>
                              <SelectItem value="Multi-Unit Block">Multi-Unit / Block of Flats</SelectItem>
                            </SelectContent>
                          </Select>
                        </Field>
                        <Field label="Number of sockets requested">
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="e.g. 4"
                            value={sockets}
                            onChange={(e) => setSockets(e.target.value)}
                          />
                        </Field>
                        <div id="charger-picker" className="scroll-mt-28 sm:col-span-2">
                          <ChargerLinesField
                            chargers={chargers}
                            defaultCategory={defaultCategory}
                            lines={lines}
                            onChange={(next) => {
                              setLines(next);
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
                          label="Standard installation cost (£, ex VAT)"
                          hint="Also ex VAT — VAT is added for you in the summary below."
                        >
                          <Input
                            type="text"
                            inputMode="decimal"
                            placeholder="e.g. 250"
                            value={labourCost}
                            onChange={(e) => setLabourCost(e.target.value)}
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
                            <span className="text-primary-ink">
                              Less: OZEV grant ({socketsNum} socket{socketsNum === 1 ? "" : "s"}, up to £500/socket)
                            </span>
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
                        disabled={submitting || submitted}
                        variant="cta"
                        className="w-fit gap-1.5"
                      >
                        {submitted ? (
                          <>
                            <Check className="size-4" />
                            Quote submitted
                          </>
                        ) : submitting ? (
                          "Submitting…"
                        ) : (
                          "Generate My Quote →"
                        )}
                      </Button>

                      {submitError && (
                        <p ref={resultRef} tabIndex={-1} role="alert" className="text-sm font-medium text-destructive outline-none">
                          {submitError}
                        </p>
                      )}

                      {submitted && (
                        <div
                          ref={resultRef}
                          tabIndex={-1}
                          role="status"
                          className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/5 px-3.5 py-3 text-sm text-foreground/80 outline-none"
                        >
                          <Check className="mt-0.5 size-4 shrink-0 text-success" />
                          <p>
                            Your quote has been submitted for review. We’ll review your submission and notify you by email
                            and in your account once it’s approved and ready to download. You can check its status anytime
                            under{" "}
                            <Link
                              href="/account/quotes"
                              className="font-medium text-primary-ink underline underline-offset-2"
                            >
                              Account → Quotes
                            </Link>
                            .
                          </p>
                        </div>
                      )}
                    </form>

                    <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-accent/30 bg-accent/5 px-3.5 py-3 text-xs text-foreground/80">
                      <span className="font-semibold text-accent">!</span>
                      <p>
                        Confirm your socket count and property details
                        carefully before you apply. Changing your mind
                        after submitting your grant application means
                        restarting the whole process for that property.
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
                      <DocCard title="Company or VAT number">
                        Companies House registration number or VAT number
                      </DocCard>
                      <DocCard title="Your Ocunio quote">Itemised, showing £500 off per socket</DocCard>
                    </DocGrid>
                    <StepLabel>Plus, depending on the property</StepLabel>
                    <DocGrid>
                      <DocListCard
                        title="Single rental house or flat"
                        items={[
                          { label: "Title deed", detail: "from the Land Registry" },
                          { label: "Parking photo", detail: "of the driveway or tenant bay" },
                        ]}
                      />
                      <DocListCard
                        title="Block of flats"
                        items={[
                          {
                            label: "Proof of authority",
                            detail: "freehold title, or RTM / management company minutes covering the parking",
                          },
                          { label: "Parking layout", detail: "site plan or photos of the marked bays" },
                        ]}
                      />
                    </DocGrid>
                  </div>

                  <Callout tone="warn" icon={<AlertTriangle />}>
                    <strong>Not eligible</strong> if a chargepoint is already required at this property, for example by
                    a new-build planning condition.
                  </Callout>

                  <DownloadLink
                    href="/documents/ozev-application-guide-residential-landlords.pdf"
                    download="OZEV Application Guide - Residential Landlords.pdf"
                    label="OZEV Application Guide"
                    note="a quick walkthrough of the GOV.UK portal"
                    kind="PDF"
                  />

                  <div className="flex flex-col gap-2.5 border-t border-border pt-4.5">
                    <StepLabel>What the GOV.UK portal asks for</StepLabel>
                    <PortalSteps
                      items={[
                        {
                          title: "Your organisation",
                          detail: "company or VAT number, contact and company address",
                        },
                        {
                          title: "Site & sockets",
                          detail: "installation type, site address, number of sockets",
                        },
                        { title: "Your installer", detail: "enter these exactly:", extra: <InstallerDetails /> },
                        { title: "Your documents", detail: "upload the items listed above" },
                      ]}
                    />
                  </div>

                  <Callout tone="info" icon={<Mail />}>
                    OZEV emails you and us once your application is approved. We can&apos;t book your installation
                    before then.
                  </Callout>

                  <ApplyButton href="https://find-government-grants.service.gov.uk/">
                    Apply for Your Landlord Grant →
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
                    Timings are a guide. You can claim up to 200 sockets a year across your portfolio, and larger
                    applications take longer, so apply for each property or block early.
                  </StepNote>
                </GuideStepCard>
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
