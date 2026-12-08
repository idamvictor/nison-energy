"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  ExternalLink,
  LoaderCircle,
  Pencil,
  Search,
  Smartphone,
  X,
} from "lucide-react";

import { PhotoCard } from "@/components/survey/photo-card";
import { AddressLookup } from "@/components/shared/address-lookup";
import { loadSurvey, saveSurvey, startSurvey, submitSurvey } from "@/lib/surveys/actions";
import {
  CABLE_OPTIONS,
  PARKING_OPTIONS,
  SURVEY_STEPS,
  SURVEY_TOKEN_KEY,
  formatMpan,
  isValidMpan,
  missingPhotoKinds,
  photoRequests,
  surveyResumePath,
  type SurveyPatch,
  type SurveyPhotoView,
  type SurveyView,
} from "@/lib/surveys/types";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export type SurveyCharger = { id: string; name: string; brand: string; image: string };

const RECOMMEND = "Please recommend a suitable charger";
const OWN = "I already have a charger I'd like to fit";
const GRANT_URL = "https://www.gov.uk/guidance/electric-vehicle-chargepoint-grant-for-renters-and-flat-owners";

const readToken = () => {
  try {
    return localStorage.getItem(SURVEY_TOKEN_KEY);
  } catch {
    return null;
  }
};
const writeToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(SURVEY_TOKEN_KEY, token);
    else localStorage.removeItem(SURVEY_TOKEN_KEY);
  } catch {}
};

/**
 * The virtual home survey. Step 01 creates the survey (and its private resume
 * link); after that every answer auto-saves, photos upload as they're taken,
 * and the link / this device picks up where the customer left off.
 */
export function SurveyApp({
  chargers,
  initialToken,
  initialSurvey,
  linkInvalid,
  initialOrderRef,
}: {
  chargers: SurveyCharger[];
  /** From a /virtual-survey/r/<token> link. */
  initialToken?: string;
  initialSurvey?: SurveyView | null;
  linkInvalid?: boolean;
  /** From an order email / checkout link (?ref=). */
  initialOrderRef?: string;
}) {
  const [token, setToken] = useState<string | null>(initialToken ?? null);
  const [survey, setSurvey] = useState<SurveyView | null>(initialSurvey ?? null);
  const [booting, setBooting] = useState(!initialToken && !linkInvalid);
  const [step, setStep] = useState(() => (initialSurvey?.status === "NeedsPhotos" ? 4 : initialSurvey ? firstOpenStep(initialSurvey) : 0));
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const pending = useRef<SurveyPatch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panelRef = useRef<HTMLDivElement>(null);

  // A resume link wins; otherwise pick up this device's survey.
  useEffect(() => {
    if (initialToken) {
      writeToken(initialToken);
      return;
    }
    if (linkInvalid) return;
    const saved = readToken();
    (saved ? loadSurvey(saved) : Promise.resolve(null))
      .then((res) => {
        if (!saved || !res) return;
        if (res.ok) {
          setToken(saved);
          setSurvey(res.survey);
          setStep(res.survey.status === "NeedsPhotos" ? 4 : firstOpenStep(res.survey));
        } else writeToken(null);
      })
      .finally(() => setBooting(false));
  }, [initialToken, linkInvalid]);

  // A failed save schedules a retry tick; the tick re-runs the save.
  const [retry, setRetry] = useState(0);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    pending.current = {};
    if (!token || Object.keys(patch).length === 0) return;
    setSaveState("saving");
    const res = await saveSurvey(token, patch).catch(() => null);
    if (res?.ok) return setSaveState("saved");
    // Keep the unsaved changes (newer edits win) and try again shortly.
    pending.current = { ...patch, ...pending.current };
    setSaveState("error");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setRetry((n) => n + 1), 3000);
  }, [token]);
  useEffect(() => {
    if (retry === 0) return;
    const id = setTimeout(() => void flush(), 0);
    return () => clearTimeout(id);
  }, [retry, flush]);

  /** Update locally now, auto-save shortly after. */
  const update = (patch: SurveyPatch) => {
    setSurvey((s) => (s ? { ...s, ...patch } : s));
    pending.current = { ...pending.current, ...patch };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  };

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flush]);

  const go = (to: number) => {
    void flush();
    setError(null);
    setDirection(to > step ? "forward" : "back");
    setStep(to);
    requestAnimationFrame(() => {
      const top = panelRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 70 || top > window.innerHeight * 0.45) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const statuses = useMemo(() => SURVEY_STEPS.map((_, i) => stepStatus(i, survey)), [survey]);
  const locked = survey?.status === "Submitted" || survey?.status === "Approved";

  if (booting) {
    return (
      <Shell>
        <div className="grid min-h-[40vh] place-items-center text-muted-foreground">
          <LoaderCircle className="size-6 animate-spin" />
        </div>
      </Shell>
    );
  }

  if (linkInvalid) {
    return (
      <Shell>
        <Notice
          title="This survey link has expired"
          body="Links work for 60 days. Start a new survey and we'll email you a fresh link."
          action={{ label: "Start a new survey", href: "/virtual-survey" }}
        />
      </Shell>
    );
  }

  if (survey && locked) {
    return (
      <Shell saveState="idle">
        <Finished survey={survey} />
      </Shell>
    );
  }

  async function handleStart(input: { firstName: string; lastName: string; email: string; phone: string; orderRef: string; website: string }) {
    setBusy(true);
    setError(null);
    const res = await startSurvey(input).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) return { errors: res && !res.ok ? res.errors : undefined, error: res && !res.ok ? res.error : "Something went wrong — please try again." };
    setToken(res.token);
    writeToken(res.token);
    setSurvey(res.survey);
    setSaveState("saved");
    go(1);
    return {};
  }

  async function handleSubmit() {
    if (!token) return;
    setBusy(true);
    await flush();
    const res = await submitSurvey(token).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) return setError(res && !res.ok ? res.error : "Something went wrong — please try again.");
    setSurvey((s) => (s ? { ...s, status: "Submitted" } : s));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const canNext = step === 0 ? false : statuses[step] === "done" || step === 6;

  return (
    <Shell saveState={survey ? saveState : undefined} onPhone={survey && token ? () => setQrOpen(true) : undefined}>
      {survey?.status === "NeedsPhotos" && (
        <div className="deal-reveal mb-6 flex gap-3 border-l-4 border-accent bg-white p-4 sm:p-5">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-accent-strong" />
          <div>
            <p className="font-semibold text-foreground">A quick retake, please</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {survey.reviewNote || "Our engineer needs a clearer photo of the items highlighted below."} Retake the highlighted photos, then submit again.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        <StepRail current={step} statuses={statuses} enabled={Boolean(survey)} onGo={go} />

        <div ref={panelRef} className="min-w-0 scroll-mt-24">
          <div key={step} data-direction={direction} className="deal-step-enter border border-[var(--deal-line)] bg-white p-5 sm:p-8">
            {step === 0 && <AboutStep survey={survey} busy={busy} onStart={handleStart} onUpdate={update} initialOrderRef={initialOrderRef} />}
            {survey && token && step === 1 && <ChargerStep survey={survey} chargers={chargers} onUpdate={update} />}
            {survey && step === 2 && <ParkingStep survey={survey} onUpdate={update} />}
            {survey && step === 3 && <CableStep survey={survey} onUpdate={update} />}
            {survey && token && step === 4 && (
              <PhotosStep
                survey={survey}
                token={token}
                onUpdate={update}
                onPhotos={(fn) => setSurvey((s) => (s ? { ...s, photos: fn(s.photos) } : s))}
                onPhone={() => setQrOpen(true)}
              />
            )}
            {survey && step === 5 && <DetailsStep survey={survey} onUpdate={update} />}
            {survey && step === 6 && <ReviewStep survey={survey} chargers={chargers} statuses={statuses} onEdit={go} />}
          </div>

          {/* Back / Continue */}
          {step > 0 && (
            <div className="sticky bottom-0 z-30 -mx-4 mt-5 flex items-center gap-3 border-t border-[var(--deal-line)] bg-[var(--deal-page)]/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
              <button
                type="button"
                onClick={() => go(step - 1)}
                className="deal-press inline-flex h-13 items-center gap-2 bg-white px-5 text-[15px] font-semibold text-foreground ring-1 ring-[var(--deal-line-strong)] ring-inset hover:ring-foreground"
              >
                <ArrowLeft className="size-4" /> Back
              </button>
              {step < 6 ? (
                <button
                  type="button"
                  onClick={() => go(step + 1)}
                  disabled={!canNext}
                  className="deal-press group inline-flex h-13 flex-1 items-center justify-center gap-2 bg-accent px-6 text-base font-bold text-accent-foreground transition-[background-color,opacity] hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Continue <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={busy || statuses.slice(0, 6).some((s) => s !== "done")}
                  className="deal-press inline-flex h-13 flex-1 items-center justify-center gap-2 bg-accent px-6 text-base font-bold text-accent-foreground transition-[background-color,opacity] hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy ? <LoaderCircle className="size-5 animate-spin" /> : <Check className="size-5" strokeWidth={3} />}
                  {busy ? "Submitting…" : "Submit survey"}
                </button>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="deal-reveal mt-3 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          {step > 0 && !canNext && step < 6 && <p className="mt-2 text-xs text-muted-foreground">{STEP_HINT[step]}</p>}

          <HelpCard />
        </div>
      </div>

      {qrOpen && token && <PhoneHandoff token={token} onClose={() => setQrOpen(false)} />}
    </Shell>
  );
}

const STEP_HINT: Record<number, string> = {
  1: "Choose a charger, or ask us to recommend one.",
  2: "Choose your parking type.",
  3: "Tick the applicable cable length.",
  4: "Add each required photo to continue.",
  5: "Add your 13-digit MPAN and installation address.",
};

type StepState = "todo" | "done" | "attention";

function stepStatus(i: number, s: SurveyView | null): StepState {
  if (!s) return "todo";
  switch (i) {
    case 0:
      return "done";
    case 1:
      return s.charger ? "done" : "todo";
    case 2:
      return s.parking ? "done" : "todo";
    case 3:
      return s.cableRun ? "done" : "todo";
    case 4:
      if (s.photos.some((p) => p.flagged) && missingPhotoKinds(s.photos, s.noGas).length) return "attention";
      return missingPhotoKinds(s.photos, s.noGas).length === 0 ? "done" : "todo";
    case 5:
      return isValidMpan(s.mpan) && s.postcode.trim() && s.address.trim() ? "done" : "todo";
    default:
      return "todo";
  }
}

function firstOpenStep(s: SurveyView) {
  for (let i = 1; i < 6; i++) if (stepStatus(i, s) !== "done") return i;
  return 6;
}

// ─── Frame ────────────────────────────────────────────────────────────────────

function Shell({
  children,
  saveState,
  onPhone,
}: {
  children: React.ReactNode;
  saveState?: "idle" | "saving" | "saved" | "error";
  onPhone?: () => void;
}) {
  return (
    <div className="deal-flow min-h-screen bg-[var(--deal-page)] pb-24 lg:pb-16">
      {/* Solid ink band, angled slice. No gradients. */}
      <section className="bg-ink text-white [clip-path:polygon(0_0,100%_0,100%_calc(100%-40px),0_100%)] lg:[clip-path:polygon(0_0,100%_0,100%_calc(100%-90px),0_100%)]">
        <div className="mx-auto max-w-[1280px] px-4 pt-6 pb-20 sm:px-6 sm:pt-8 lg:px-8 lg:pb-32">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 font-mono text-[11px] tracking-[0.12em] uppercase">
            <span className="flex items-center gap-2.5">
              <span aria-hidden className="size-2 bg-accent" />
              Virtual home survey
            </span>
            {saveState && saveState !== "idle" && (
              <span className={cn("flex items-center gap-2", saveState === "error" ? "text-accent" : "text-white/60")}>
                <span
                  aria-hidden
                  className={cn("size-1.5", saveState === "saving" ? "animate-pulse bg-white/60" : saveState === "error" ? "bg-accent" : "bg-success")}
                />
                {saveState === "saving" ? "Saving…" : saveState === "error" ? "Not saved — retrying" : "All changes saved"}
              </span>
            )}
          </div>
          <div className="mt-8 flex flex-col gap-6 lg:mt-12 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="deal-reveal font-heading text-[32px] leading-[1.04] font-semibold tracking-[-0.035em] sm:text-5xl lg:text-[60px]">
                Start Your <span className="text-accent">Virtual survey</span>
              </h1>
              <p className="deal-reveal mt-4 max-w-2xl text-[15px] leading-relaxed text-white/65 sm:text-lg" style={{ animationDelay: "80ms" }}>
                Please capture the required photos and provide the requested property details. Our engineers will review the information before
                confirming your installation date.
              </p>
            </div>
            <div className="deal-reveal flex flex-wrap gap-2 font-mono text-[11px] tracking-[0.1em] uppercase lg:justify-end" style={{ animationDelay: "160ms" }}>
              {["~10 minutes", "5 photos", "Saved as you go"].map((chip) => (
                <span key={chip} className="border border-white/20 px-2.5 py-1.5 text-white/80">
                  {chip}
                </span>
              ))}
              {onPhone && (
                <button
                  type="button"
                  onClick={onPhone}
                  className="hidden items-center gap-1.5 bg-white px-2.5 py-1.5 text-ink transition-colors hover:bg-accent hover:text-accent-foreground lg:inline-flex"
                >
                  <Smartphone className="size-3.5" /> Continue on phone
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-10 max-w-[1280px] px-4 sm:px-6 lg:-mt-20 lg:px-8">{children}</div>
    </div>
  );
}

function StepRail({
  current,
  statuses,
  enabled,
  onGo,
}: {
  current: number;
  statuses: StepState[];
  enabled: boolean;
  onGo: (i: number) => void;
}) {
  const doneCount = statuses.slice(0, 6).filter((s) => s === "done").length;
  return (
    <>
      {/* Phones: compact progress */}
      <div className="border border-[var(--deal-line)] bg-white p-4 lg:hidden">
        <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.1em] uppercase">
          <span className="text-foreground">
            Step {current + 1} of {SURVEY_STEPS.length} · {SURVEY_STEPS[current]}
          </span>
          <span className="text-muted-foreground">{doneCount}/6</span>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {SURVEY_STEPS.map((label, i) => (
            <span
              key={label}
              className={cn(
                "h-1 transition-colors duration-500",
                i === current ? "bg-foreground" : statuses[i] === "done" ? "bg-accent" : statuses[i] === "attention" ? "bg-destructive" : "bg-[var(--deal-line)]",
              )}
            />
          ))}
        </div>
      </div>

      {/* Desktop: sticky rail */}
      <nav aria-label="Survey sections" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        <ol className="border border-[var(--deal-line)] bg-white">
          {SURVEY_STEPS.map((label, i) => {
            const status = statuses[i];
            const active = i === current;
            return (
              <li key={label} className="border-b border-[var(--deal-line)] last:border-0">
                <button
                  type="button"
                  disabled={!enabled && i > 0}
                  onClick={() => onGo(i)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    active ? "bg-ink text-white" : "hover:bg-[var(--deal-wash)]",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center font-mono text-[11px]",
                      status === "done" && !active && "bg-accent text-accent-foreground",
                      status === "attention" && "bg-destructive text-white",
                      active && status !== "attention" && "bg-white text-ink",
                      status === "todo" && !active && "ring-1 ring-[var(--deal-line-strong)] ring-inset text-muted-foreground",
                    )}
                  >
                    {status === "done" && !active ? (
                      <Check key="d" className="deal-check-in size-3.5" strokeWidth={3} />
                    ) : status === "attention" ? (
                      "!"
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  <span className={cn("text-sm font-semibold", !active && "text-foreground")}>{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 px-1 text-xs leading-relaxed text-muted-foreground">
          Your progress is saved automatically, so you can leave and return whenever you&apos;re ready.
        </p>
      </nav>
    </>
  );
}

function StepHead({ n, title, body }: { n: number; title: string; body?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className="font-mono text-[11px] tracking-[0.12em] text-accent-strong uppercase">Step {String(n).padStart(2, "0")}</p>
      <h2 className="mt-1.5 font-heading text-[26px] leading-tight font-semibold tracking-[-0.025em] text-foreground sm:text-[30px]">{title}</h2>
      {body && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{body}</p>}
    </div>
  );
}

// ─── 01 Details ───────────────────────────────────────────────────────────────

function AboutStep({
  survey,
  busy,
  onStart,
  onUpdate,
  initialOrderRef = "",
}: {
  survey: SurveyView | null;
  busy: boolean;
  initialOrderRef?: string;
  onStart: (input: { firstName: string; lastName: string; email: string; phone: string; orderRef: string; website: string }) => Promise<{ errors?: Record<string, string>; error?: string }>;
  onUpdate: (p: SurveyPatch) => void;
}) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", orderRef: initialOrderRef, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  if (survey) {
    return (
      <>
        <StepHead n={1} title={`Welcome back, ${survey.firstName}`} body="Your survey is saved. Update your details below, or carry on where you left off." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" value={survey.firstName} onChange={(v) => onUpdate({ firstName: v })} autoComplete="given-name" />
          <Field label="Last name" value={survey.lastName} onChange={(v) => onUpdate({ lastName: v })} autoComplete="family-name" />
          <Field label="Email" value={survey.email} onChange={() => {}} disabled />
          <Field label="Phone" value={survey.phone} onChange={(v) => onUpdate({ phone: v })} type="tel" autoComplete="tel" />
          <Field label="Order reference (optional)" value={survey.orderRef} onChange={(v) => onUpdate({ orderRef: v })} placeholder="e.g. ORD-123456" />
        </div>
      </>
    );
  }

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));
  async function start() {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = "Enter your first name.";
    if (!form.lastName.trim()) e.lastName = "Enter your last name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email address.";
    if (form.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a valid UK phone number.";
    setErrors(e);
    if (Object.keys(e).length) return;
    const res = await onStart(form);
    if (res.errors) setErrors(res.errors);
    setError(res.error ?? null);
  }

  return (
    <>
      <StepHead
        n={1}
        title="Let's start with you"
        body="We'll save your survey as you go and email you a private link, so you can finish it later — or on your phone."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void start();
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        <Field label="First name" value={form.firstName} onChange={set("firstName")} error={errors.firstName} autoComplete="given-name" />
        <Field label="Last name" value={form.lastName} onChange={set("lastName")} error={errors.lastName} autoComplete="family-name" />
        <Field label="Email" value={form.email} onChange={set("email")} error={errors.email} type="email" autoComplete="email" />
        <Field label="Phone" value={form.phone} onChange={set("phone")} error={errors.phone} type="tel" autoComplete="tel" />
        <Field
          label="Order reference (optional)"
          value={form.orderRef}
          onChange={set("orderRef")}
          placeholder="e.g. ORD-123456"
          hint="From your order confirmation, if you've already ordered."
          className="sm:col-span-2"
        />
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website")(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="deal-press group inline-flex h-13 w-full items-center justify-center gap-2 bg-accent px-6 text-base font-bold text-accent-foreground hover:bg-accent-strong disabled:opacity-50 sm:w-auto"
          >
            {busy ? <LoaderCircle className="size-5 animate-spin" /> : null}
            Start my survey <ArrowRight className="size-4.5 transition-transform group-hover:translate-x-1" />
          </button>
          {error && <p className="mt-2 text-sm font-medium text-destructive">{error}</p>}
          <p className="mt-3 text-xs text-muted-foreground">
            We use these details to review your survey and book your installation. See our{" "}
            <Link href="/privacy-policy" target="_blank" className="underline underline-offset-2">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </form>
    </>
  );
}

// ─── 02 Charger ───────────────────────────────────────────────────────────────

function ChargerStep({ survey, chargers, onUpdate }: { survey: SurveyView; chargers: SurveyCharger[]; onUpdate: (p: SurveyPatch) => void }) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("All");
  const brands = useMemo(() => ["All", ...[...new Set(chargers.map((c) => c.brand))].sort()], [chargers]);
  const shown = chargers.filter(
    (c) => (brand === "All" || c.brand === brand) && (!query.trim() || `${c.brand} ${c.name}`.toLowerCase().includes(query.trim().toLowerCase())),
  );
  const pick = (charger: string, chargerProductId = "") => onUpdate({ charger, chargerProductId });

  return (
    <>
      <StepHead n={2} title="Which charger are you interested in?" body="Pick the charger you've ordered or have in mind — or let us recommend one." />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {[RECOMMEND, OWN].map((label) => (
          <Choice key={label} selected={survey.charger === label} onClick={() => pick(label)} title={label} />
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chargers…"
            className="h-11 w-full bg-white pr-3 pl-9 text-base ring-1 ring-[var(--deal-line-strong)] ring-inset outline-none focus:ring-2 focus:ring-foreground"
          />
        </label>
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {brands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBrand(b)}
              className={cn(
                "h-9 shrink-0 px-3 text-[13px] font-semibold ring-1 ring-inset transition-colors",
                brand === b ? "bg-foreground text-background ring-foreground" : "bg-white text-foreground/75 ring-[var(--deal-line-strong)] hover:ring-foreground",
              )}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div role="radiogroup" aria-label="Chargers" className="mt-4 grid max-h-[560px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 xl:grid-cols-4">
        {shown.map((c) => {
          const selected = survey.chargerProductId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => pick(c.name, c.id)}
              className={cn(
                "deal-press group relative flex flex-col bg-white p-2.5 text-left ring-inset transition-shadow",
                selected ? "ring-2 ring-foreground" : "ring-1 ring-[var(--deal-line)] hover:ring-foreground/40",
              )}
            >
              <span className="relative grid aspect-square place-items-center bg-[var(--deal-wash)]">
                <Image src={c.image} alt="" width={160} height={160} className="h-[78%] w-auto object-contain transition-transform duration-500 group-hover:scale-105" />
                {selected && (
                  <span className="deal-check-in absolute top-1.5 right-1.5 grid size-6 place-items-center bg-foreground text-background">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="mt-2 font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">{c.brand}</span>
              <span className="line-clamp-2 text-[13px] leading-snug font-semibold text-foreground">{c.name}</span>
            </button>
          );
        })}
        {shown.length === 0 && <p className="col-span-full py-10 text-center text-sm text-muted-foreground">No chargers match — try another search.</p>}
      </div>
    </>
  );
}

// ─── 03 Parking ───────────────────────────────────────────────────────────────

function ParkingStep({ survey, onUpdate }: { survey: SurveyView; onUpdate: (p: SurveyPatch) => void }) {
  const chosen = PARKING_OPTIONS.find((o) => o.key === survey.parking);
  return (
    <>
      <StepHead n={3} title="Where will you park to charge?" body="This decides which parking photo we ask for, and whether you may qualify for the OZEV grant." />
      <div role="radiogroup" aria-label="Parking" className="grid gap-3 sm:grid-cols-3">
        {PARKING_OPTIONS.map((o, i) => {
          const selected = survey.parking === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onUpdate({ parking: o.key })}
              className={cn(
                "deal-press deal-reveal group flex flex-col bg-white text-left ring-inset transition-shadow",
                selected ? "ring-2 ring-foreground" : "ring-1 ring-[var(--deal-line)] hover:ring-foreground/40",
              )}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="relative aspect-[4/3] overflow-hidden bg-[var(--deal-wash)]">
                <Image src={o.image} alt="" fill sizes="(min-width: 640px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                <span
                  className={cn(
                    "absolute top-2 left-2 px-2 py-1 font-mono text-[10px] font-bold tracking-[0.1em] uppercase",
                    o.eligible ? "bg-success text-white" : "bg-destructive text-white",
                  )}
                >
                  {o.eligible ? "✓ Eligible" : "✕ Not eligible"}
                </span>
                {selected && (
                  <span className="deal-check-in absolute top-2 right-2 grid size-7 place-items-center bg-foreground text-background">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="p-4">
                <span className="block text-[15px] font-semibold text-foreground">{o.title}</span>
                <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{o.body}</span>
              </span>
            </button>
          );
        })}
      </div>
      {chosen && !chosen.eligible && (
        <p className="deal-reveal mt-4 border-l-2 border-accent bg-accent/8 px-3 py-2.5 text-[13px] leading-snug text-foreground/80">
          You can still go ahead with an installation — it just won&apos;t qualify for the renters &amp; flat owners grant. Talk to us about the options for your building.
        </p>
      )}
      <a href={GRANT_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-ink hover:underline">
        Read the GOV.UK grant guidance <ExternalLink className="size-3.5" />
      </a>
    </>
  );
}

// ─── 04 Cable run ─────────────────────────────────────────────────────────────

function CableStep({ survey, onUpdate }: { survey: SurveyView; onUpdate: (p: SurveyPatch) => void }) {
  const idx = CABLE_OPTIONS.findIndex((o) => o.key === survey.cableRun);
  const chosen = CABLE_OPTIONS[idx];
  return (
    <>
      <StepHead
        n={4}
        title="How far is the charger from your fuse box?"
        body="Your standard installation includes up to 10 metres of cable. Any additional cable requirements will be assessed following your digital survey. Tick the applicable length."
      />
      <CableDiagram fraction={idx < 0 ? 0 : (idx + 1) / CABLE_OPTIONS.length} label={chosen?.label} />
      <div role="radiogroup" aria-label="Cable run" className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {CABLE_OPTIONS.map((o) => {
          const selected = survey.cableRun === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onUpdate({ cableRun: o.key })}
              className={cn(
                "deal-press flex flex-col items-start gap-1 p-4 text-left ring-inset transition-[box-shadow,background-color]",
                selected ? "bg-ink text-white ring-2 ring-ink" : "bg-white ring-1 ring-[var(--deal-line-strong)] hover:ring-foreground",
              )}
            >
              <span className="font-heading text-xl font-semibold tracking-tight">{o.label}</span>
              <span className={cn("text-sm font-semibold", o.included ? "text-success" : selected ? "text-accent" : "text-accent-strong")}>
                {o.note}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Your standard installation includes up to 10 metres of cable. If your installation requires a cable run of between 10 and 20
        metres, any additional costs will be confirmed following review of your digital survey.
      </p>
    </>
  );
}

/** Fuse board → wall → charger, with the cable line drawn to the chosen length. */
function CableDiagram({ fraction, label }: { fraction: number; label?: string }) {
  const length = 520;
  return (
    <div className="border border-[var(--deal-line)] bg-[var(--deal-wash)] p-4 sm:p-6">
      <svg viewBox="0 0 640 120" className="w-full" role="img" aria-label={label ? `Cable run ${label}` : "Cable run"}>
        <rect x="8" y="34" width="52" height="64" fill="var(--ink)" />
        <rect x="16" y="44" width="36" height="10" fill="var(--accent)" />
        <rect x="16" y="60" width="36" height="4" fill="rgb(255 255 255 / 0.4)" />
        <rect x="16" y="70" width="36" height="4" fill="rgb(255 255 255 / 0.4)" />
        <text x="34" y="116" textAnchor="middle" className="fill-muted-foreground font-mono" fontSize="11">FUSE BOARD</text>
        <line x1="60" y1="66" x2={60 + length} y2="66" stroke="var(--deal-line-strong)" strokeWidth="4" strokeDasharray="6 8" />
        <line
          x1="60"
          y1="66"
          x2={60 + length}
          y2="66"
          stroke="var(--accent)"
          strokeWidth="6"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - fraction)}
          style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(0.22,1,0.36,1)" }}
        />
        <rect x="580" y="30" width="44" height="64" fill="var(--ink)" />
        <circle cx="602" cy="56" r="10" fill="none" stroke="var(--accent)" strokeWidth="4" />
        <text x="602" y="116" textAnchor="middle" className="fill-muted-foreground font-mono" fontSize="11">CHARGER</text>
        {label && (
          <text x="320" y="48" textAnchor="middle" className="fill-foreground font-mono" fontSize="14" fontWeight="700">
            {label.toUpperCase()}
          </text>
        )}
      </svg>
    </div>
  );
}

// ─── 05 Photos ────────────────────────────────────────────────────────────────

function PhotosStep({
  survey,
  token,
  onUpdate,
  onPhotos,
  onPhone,
}: {
  survey: SurveyView;
  token: string;
  onUpdate: (p: SurveyPatch) => void;
  onPhotos: (fn: (photos: SurveyPhotoView[]) => SurveyPhotoView[]) => void;
  onPhone: () => void;
}) {
  const requests = photoRequests(survey.parking || null);
  const required = requests.filter((r) => r.required && !(r.kind === "gas-bond" && survey.noGas));
  const missing = missingPhotoKinds(survey.photos, survey.noGas);
  const done = required.length - missing.length;

  return (
    <>
      <StepHead
        n={5}
        title="Your photos"
        body="Ensure each photo is clear and taken close enough to show the object in detail. On your phone, tap Take Photo to begin the survey."
      />

      <div className="mb-6 border border-[var(--deal-line)] bg-[var(--deal-wash)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs tracking-[0.1em] uppercase">
            {missing.length === 0 ? (
              <span className="flex items-center gap-1.5 text-success">
                <Check className="size-4" strokeWidth={3} /> All required photos added
              </span>
            ) : (
              <span className="text-foreground">
                Required photos <span className="deal-num font-bold">{done} / {required.length}</span>
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onPhone}
            className="hidden items-center gap-1.5 text-[13px] font-semibold text-primary-ink hover:underline lg:inline-flex"
          >
            <Smartphone className="size-4" /> Prefer to continue on your phone? Simply scan the QR code to continue.
          </button>
        </div>
        <div className="mt-3 grid gap-1" style={{ gridTemplateColumns: `repeat(${required.length}, minmax(0,1fr))` }}>
          {required.map((r) => (
            <span key={r.kind} className={cn("h-1.5 transition-colors duration-500", missing.includes(r.kind) ? "bg-[var(--deal-line)]" : "bg-accent")} />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {requests.map((r, i) => (
          <PhotoCard
            key={r.kind}
            index={i}
            request={r}
            token={token}
            photos={survey.photos.filter((p) => p.kind === r.kind)}
            notNeeded={r.kind === "gas-bond" && survey.noGas}
            extra={
              r.kind === "gas-bond" ? (
                <label className="flex w-fit cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-foreground">
                  <input
                    type="checkbox"
                    checked={survey.noGas}
                    onChange={(e) => onUpdate({ noGas: e.target.checked })}
                    className="size-4.5 accent-[var(--foreground)]"
                  />
                  We don&apos;t have a gas supply
                </label>
              ) : undefined
            }
            onUploaded={(photo) => onPhotos((list) => [...list, photo])}
            onRemoved={(id) => onPhotos((list) => list.filter((p) => p.id !== id))}
          />
        ))}
      </div>
    </>
  );
}

// ─── 06 MPAN & address ────────────────────────────────────────────────────────

function DetailsStep({ survey, onUpdate }: { survey: SurveyView; onUpdate: (p: SurveyPatch) => void }) {
  const mpanDigits = survey.mpan.replace(/\D/g, "");
  return (
    <>
      <StepHead n={6} title="MPAN & installation address" />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-foreground">MPAN number</span>
            <input
              value={formatMpan(survey.mpan)}
              onChange={(e) => onUpdate({ mpan: e.target.value.replace(/\D/g, "").slice(0, 13) })}
              inputMode="numeric"
              autoComplete="off"
              placeholder="00 0000 0000 000"
              className={cn(
                "deal-num h-14 w-full bg-white px-4 font-mono text-xl tracking-[0.12em] ring-inset outline-none focus:ring-2 focus:ring-foreground",
                mpanDigits.length > 0 && !isValidMpan(mpanDigits) ? "ring-1 ring-accent" : "ring-1 ring-[var(--deal-line-strong)]",
              )}
            />
          </label>
          <div className="mt-2 flex gap-1" aria-hidden>
            {Array.from({ length: 13 }, (_, i) => (
              <span key={i} className={cn("h-1 flex-1 transition-colors duration-200", i < mpanDigits.length ? "bg-accent" : "bg-[var(--deal-line)]")} />
            ))}
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
            Your 13-digit MPAN is on your electricity bill. We need it to apply to your network operator (DNO), who approves the supply for your charger —
            installation dates can&apos;t be guaranteed until that approval comes through.
          </p>
        </div>
        <figure className="border border-[var(--deal-line)] bg-white p-2">
          <Image src="/survey/examples/mpan.jpg" alt="Example: where to find the MPAN on an electricity bill" width={541} height={294} className="h-auto w-full" />
          <figcaption className="mt-1.5 font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">Where to find your MPAN</figcaption>
        </figure>
      </div>

      <div className="mt-8 border-t border-[var(--deal-line)] pt-6">
        <p className="mb-4 text-[15px] font-semibold text-foreground">Installation address</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Postcode" value={survey.postcode} onChange={(v) => onUpdate({ postcode: v.toUpperCase() })} autoComplete="postal-code" />
          <Field label="Town / city" value={survey.city} onChange={(v) => onUpdate({ city: v })} autoComplete="address-level2" />
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-[13px] font-semibold text-foreground">Address</span>
            <AddressLookup
              postcode={survey.postcode}
              name="address"
              autoComplete="address-line1"
              value={survey.address}
              onValueChange={(v) => onUpdate({ address: v })}
              onTown={(town) => !survey.city && onUpdate({ city: town })}
              inputClassName="h-12 w-full bg-white px-3.5 text-base ring-1 ring-[var(--deal-line-strong)] ring-inset outline-none focus:ring-2 focus:ring-foreground"
            />
          </label>
          <Field label="Flat, building etc. (optional)" value={survey.addressLine2} onChange={(v) => onUpdate({ addressLine2: v })} autoComplete="address-line2" className="sm:col-span-2" />
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-[13px] font-semibold text-foreground">Anything else we should know? (optional)</span>
            <textarea
              rows={3}
              value={survey.notes}
              onChange={(e) => onUpdate({ notes: e.target.value })}
              placeholder="Access, a preferred charger position, a second fuse board…"
              className="w-full bg-white px-3.5 py-2.5 text-base ring-1 ring-[var(--deal-line-strong)] ring-inset outline-none focus:ring-2 focus:ring-foreground"
            />
          </label>
        </div>
      </div>
    </>
  );
}

// ─── 07 Review ────────────────────────────────────────────────────────────────

function ReviewStep({
  survey,
  statuses,
  onEdit,
}: {
  survey: SurveyView;
  chargers: SurveyCharger[];
  statuses: StepState[];
  onEdit: (i: number) => void;
}) {
  const cable = CABLE_OPTIONS.find((o) => o.key === survey.cableRun);
  const parking = PARKING_OPTIONS.find((o) => o.key === survey.parking);
  const good = survey.photos.filter((p) => !p.flagged);
  const rows: { step: number; label: string; value: React.ReactNode }[] = [
    { step: 0, label: "You", value: `${survey.firstName} ${survey.lastName} · ${survey.email} · ${survey.phone}` },
    { step: 1, label: "Charger", value: survey.charger || "—" },
    { step: 2, label: "Parking", value: parking?.title ?? "—" },
    { step: 3, label: "Cable run", value: cable ? `${cable.label} · ${cable.note.toLowerCase()}` : "—" },
    { step: 4, label: "Photos", value: `${good.length} photo${good.length === 1 ? "" : "s"}${survey.noGas ? " · no gas supply" : ""}` },
    {
      step: 5,
      label: "MPAN & address",
      value: survey.mpan ? `${formatMpan(survey.mpan)} · ${[survey.address, survey.addressLine2, survey.city, survey.postcode].filter(Boolean).join(", ")}` : "—",
    },
  ];
  return (
    <>
      <StepHead n={7} title="Check and submit" body="Our engineers review your survey, usually within 1–2 working days." />
      <ul className="grid gap-px bg-[var(--deal-line)]">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-4 bg-white py-3.5">
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center",
                statuses[r.step] === "done" ? "bg-accent text-accent-foreground" : "bg-destructive text-white",
              )}
            >
              {statuses[r.step] === "done" ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">{r.label}</span>
              <span className="block text-[14px] break-words text-foreground">{r.value}</span>
            </span>
            <button type="button" onClick={() => onEdit(r.step)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary-ink hover:underline">
              <Pencil className="size-3.5" /> Edit
            </button>
          </li>
        ))}
      </ul>
      {good.length > 0 && (
        <ul className="mt-5 grid grid-cols-5 gap-1.5 sm:grid-cols-8">
          {good.slice(0, 16).map((p) => (
            <li key={p.id} className="aspect-square overflow-hidden bg-[var(--deal-wash)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- private, token-gated */}
              <img src={p.url} alt="" className="size-full object-cover" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// ─── Finished / notices / help ───────────────────────────────────────────────

function Finished({ survey }: { survey: SurveyView }) {
  const approved = survey.status === "Approved";
  const steps = [
    { title: "We review your survey", body: "Our engineers check your photos and details, usually within 1–2 working days." },
    { title: "We confirm or ask for a retake", body: "If a photo needs another go, we'll email you a link straight back to it." },
    { title: "We book your installation", body: "Once approved, we'll be in touch to arrange your installation date." },
  ];
  return (
    <div className="mx-auto max-w-[760px] border border-[var(--deal-line)] bg-white p-6 text-center sm:p-10">
      <span className="deal-pop mx-auto grid size-20 place-items-center bg-success text-white">
        <svg viewBox="0 0 24 24" className="deal-check-draw size-10" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="square">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <p className="mt-6 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{approved ? "Survey approved" : "Survey received"}</p>
      <h2 className="mt-2 font-heading text-[28px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
        {approved ? `You're all set, ${survey.firstName}` : `Thanks, ${survey.firstName} — that's everything`}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">
        {approved
          ? "Your survey is approved for a standard installation. We'll be in touch to book your date."
          : `We've emailed a confirmation to ${survey.email}.`}
      </p>
      {!approved && (
        <ol className="mt-8 grid gap-px bg-[var(--deal-line)] text-left sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="deal-reveal bg-[var(--deal-wash)] p-4" style={{ animationDelay: `${300 + i * 120}ms` }}>
              <span className="font-mono text-xs text-accent-strong">{String(i + 1).padStart(2, "0")}</span>
              <strong className="mt-1 block text-sm text-foreground">{s.title}</strong>
              <span className="text-[13px] leading-snug text-muted-foreground">{s.body}</span>
            </li>
          ))}
        </ol>
      )}
      <Link href="/" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary-ink hover:underline">
        Back to the homepage <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

function Notice({ title, body, action }: { title: string; body: string; action: { label: string; href: string } }) {
  return (
    <div className="mx-auto max-w-xl border border-[var(--deal-line)] bg-white p-8 text-center">
      <h2 className="font-heading text-2xl font-semibold tracking-[-0.02em] text-foreground">{title}</h2>
      <p className="mt-2 text-[15px] text-muted-foreground">{body}</p>
      <a href={action.href} className="deal-press mt-6 inline-flex h-12 items-center gap-2 bg-accent px-6 font-bold text-accent-foreground hover:bg-accent-strong">
        {action.label} <ArrowRight className="size-4" />
      </a>
    </div>
  );
}

function HelpCard() {
  return (
    <aside className="mt-6 flex items-start gap-3 border border-[var(--deal-line)] bg-white p-4">
      <CircleHelp className="mt-0.5 size-5 shrink-0 text-primary-ink" />
      <p className="text-[13.5px] leading-snug text-muted-foreground">
        <strong className="text-foreground">Need a hand?</strong> If you&apos;re unsure about any part of the survey,{" "}
        <a
          href={whatsappUrl("Hi Ocunio Energy 👋 I need a hand with my virtual home survey.")}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary-ink underline underline-offset-2"
        >
          message us on WhatsApp
        </a>{" "}
        and we&apos;ll be happy to help.
      </p>
    </aside>
  );
}

/** Desktop → phone: a QR code of this survey's private link. */
function PhoneHandoff({ token, onClose }: { token: string; onClose: () => void }) {
  const [qr, setQr] = useState<string | null>(null);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}${surveyResumePath(token)}`;
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: "#0b1418", light: "#ffffff" } }).then(setQr).catch(() => setQr(null));
  }, [url]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="Continue on your phone">
      <button type="button" aria-label="Close" onClick={onClose} className="deal-backdrop absolute inset-0 bg-black/50" />
      <div className="deal-pop relative w-full max-w-sm bg-white p-6 text-center">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-3 right-3 grid size-9 place-items-center bg-[var(--deal-wash)]">
          <X className="size-4" />
        </button>
        <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Continue on your phone</p>
        <h2 className="mt-2 font-heading text-xl font-semibold text-foreground">Scan with your phone camera</h2>
        <div className="mx-auto mt-4 grid size-56 place-items-center bg-white ring-1 ring-[var(--deal-line)]">
          {qr ? (
            /* eslint-disable-next-line @next/next/no-img-element -- generated data URL */
            <img src={qr} alt="QR code linking to your survey" className="size-52" />
          ) : (
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
          )}
        </div>
        <p className="mt-4 text-[13px] leading-snug text-muted-foreground">
          Your survey opens on your phone exactly where you left it, so you can take the photos with your camera. This link is private — please don&apos;t share it.
        </p>
      </div>
    </div>
  );
}

// ─── Small bits ───────────────────────────────────────────────────────────────

function Field({
  label,
  value,
  onChange,
  error,
  hint,
  className,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[13px] font-semibold text-foreground">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          "h-12 w-full bg-white px-3.5 text-base ring-inset outline-none transition-shadow focus:ring-2 focus:ring-foreground disabled:bg-[var(--deal-wash)] disabled:text-muted-foreground",
          error ? "ring-1 ring-destructive" : "ring-1 ring-[var(--deal-line-strong)] hover:ring-foreground/40",
        )}
        {...rest}
      />
      {hint && !error && <span className="text-xs text-muted-foreground">{hint}</span>}
      {error && <span role="alert" className="deal-reveal text-xs font-medium text-destructive">{error}</span>}
    </label>
  );
}

function Choice({ selected, onClick, title }: { selected: boolean; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "deal-press flex min-h-14 items-center justify-between gap-3 px-4 py-3 text-left text-[15px] font-semibold ring-inset transition-[box-shadow,background-color]",
        selected ? "bg-ink text-white ring-2 ring-ink" : "bg-white text-foreground ring-1 ring-[var(--deal-line-strong)] hover:ring-foreground",
      )}
    >
      {title}
      <span className={cn("grid size-6 shrink-0 place-items-center", selected ? "bg-accent text-accent-foreground" : "ring-1 ring-[var(--deal-line-strong)] ring-inset")}>
        {selected && <Check key="c" className="deal-check-in size-3.5" strokeWidth={3} />}
      </span>
    </button>
  );
}
