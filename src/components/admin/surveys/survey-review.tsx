"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Flag, LoaderCircle, Mail, Send, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { approveSurvey, requestSurveyPhotos, sendSurveyReminder, setSurveyPhotoFlag } from "@/lib/surveys/actions";
import type { SurveyStatus } from "@/lib/surveys/types";
import { cn } from "@/lib/utils";

export type ReviewPhoto = { id: string; url: string; flagged: boolean };
export type ReviewGroup = { kind: string; title: string; required: boolean; notNeeded: boolean; photos: ReviewPhoto[] };

/** Photo board (grouped by request) + lightbox + approve / request-retakes. */
export function SurveyReview({
  surveyId,
  status,
  groups,
  customerName,
}: {
  surveyId: string;
  status: SurveyStatus;
  groups: ReviewGroup[];
  customerName: string;
}) {
  const router = useRouter();
  const [flags, setFlags] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(groups.flatMap((g) => g.photos.map((p) => [p.id, p.flagged]))),
  );
  const [busyPhoto, setBusyPhoto] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [remindOpen, setRemindOpen] = useState(false);
  const [reminded, setReminded] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const all = groups.flatMap((g) => g.photos.map((p) => ({ ...p, title: g.title })));
  const flaggedCount = Object.values(flags).filter(Boolean).length;
  const reviewable = status === "Submitted" || status === "Approved" || status === "NeedsPhotos";
  const canAct = status === "Submitted";

  async function toggleFlag(id: string) {
    const next = !flags[id];
    setBusyPhoto(id);
    setFlags((f) => ({ ...f, [id]: next }));
    const res = await setSurveyPhotoFlag(id, next).catch(() => null);
    setBusyPhoto(null);
    if (!res?.ok) {
      setFlags((f) => ({ ...f, [id]: !next }));
      setError("Couldn't update that photo — try again.");
    }
  }

  function approve() {
    setError(null);
    startTransition(async () => {
      const res = await approveSurvey(surveyId);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  function sendRequest() {
    setError(null);
    startTransition(async () => {
      const res = await requestSurveyPhotos(surveyId, note);
      if (!res.ok) return setError(res.error);
      setRequestOpen(false);
      setNote("");
      router.refresh();
    });
  }

  function sendReminder() {
    setError(null);
    startTransition(async () => {
      const res = await sendSurveyReminder(surveyId);
      if (!res.ok) {
        setRemindOpen(false);
        return setError(res.error);
      }
      setRemindOpen(false);
      setReminded(true);
      router.refresh();
    });
  }

  const step = useCallback(
    (dir: 1 | -1) => setLightbox((i) => (i === null ? i : (i + dir + all.length) % all.length)),
    [all.length],
  );
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, step]);

  const current = lightbox === null ? null : all[lightbox];

  return (
    <div className="flex flex-col gap-5">
      {/* Action bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          <p className="font-medium text-foreground">
            {status === "Submitted" && "Ready for review"}
            {status === "Approved" && "Approved — installation can be booked"}
            {status === "NeedsPhotos" && "Waiting for the customer's retakes"}
            {status === "Draft" && "Customer is still filling this in"}
          </p>
          <p className="text-muted-foreground">
            {canAct
              ? flaggedCount > 0
                ? `${flaggedCount} photo${flaggedCount === 1 ? "" : "s"} flagged for retake.`
                : "Flag any unclear photo, then request retakes — or approve."
              : status === "Draft"
                ? reminded
                  ? "Reminder sent with a fresh link to finish their survey."
                  : "Send a reminder if they seem to have stopped."
                : "Flag photos below to prepare a retake request."}
          </p>
        </div>
        {status === "Draft" && (
          <Button variant="outline" disabled={pending} onClick={() => setRemindOpen(true)}>
            <Mail /> Send reminder
          </Button>
        )}
        {canAct && (
          <div className="flex gap-2">
            <Button variant="outline" disabled={pending || flaggedCount === 0} onClick={() => setRequestOpen(true)}>
              <Flag /> Request better photos
            </Button>
            <Button disabled={pending || flaggedCount > 0} onClick={approve}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Check />} Approve survey
            </Button>
          </div>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Photo board */}
      {groups.map((g) => (
        <section key={g.kind} className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">{g.title}</h3>
            <span
              className={cn(
                "text-xs font-medium",
                g.notNeeded
                  ? "text-muted-foreground"
                  : g.photos.some((p) => !flags[p.id])
                    ? "text-success"
                    : g.required
                      ? "text-destructive"
                      : "text-muted-foreground",
              )}
            >
              {g.notNeeded
                ? "Not needed (no gas supply)"
                : g.photos.length === 0
                  ? g.required
                    ? "Missing"
                    : "None added"
                  : `${g.photos.length} photo${g.photos.length === 1 ? "" : "s"}`}
            </span>
          </div>
          {g.photos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {g.photos.map((p) => {
                const idx = all.findIndex((x) => x.id === p.id);
                const flagged = flags[p.id];
                return (
                  <li key={p.id} className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setLightbox(idx)}
                      className={cn(
                        "relative aspect-[4/3] overflow-hidden rounded-lg bg-muted ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-ring",
                        flagged && "ring-2 ring-accent",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- private, session-gated */}
                      <img src={p.url} alt={g.title} loading="lazy" className="size-full object-cover" />
                      {flagged && (
                        <span className="absolute inset-x-0 bottom-0 bg-accent py-0.5 text-center text-[11px] font-bold text-accent-foreground">
                          RETAKE
                        </span>
                      )}
                    </button>
                    {reviewable && (
                      <Button
                        size="sm"
                        variant={flagged ? "default" : "outline"}
                        disabled={busyPhoto === p.id || status === "Approved"}
                        onClick={() => toggleFlag(p.id)}
                      >
                        {busyPhoto === p.id ? <LoaderCircle className="animate-spin" /> : <Flag />}
                        {flagged ? "Flagged" : "Flag for retake"}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}

      {/* Lightbox */}
      <Dialog open={current !== null} onOpenChange={(open) => !open && setLightbox(null)}>
        <DialogContent className="max-w-[min(92vw,1100px)] gap-3 p-3 sm:max-w-[min(92vw,1100px)]">
          <DialogHeader className="px-1">
            <DialogTitle className="text-sm">
              {current?.title}{" "}
              <span className="font-normal text-muted-foreground">
                · {lightbox !== null ? lightbox + 1 : 0} of {all.length}
              </span>
            </DialogTitle>
            <DialogDescription className="sr-only">Survey photo viewer</DialogDescription>
          </DialogHeader>
          {current && (
            <div className="relative grid place-items-center bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element -- private, session-gated */}
              <img src={current.url} alt={current.title} className="max-h-[75vh] w-auto object-contain" />
              {all.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                    className="absolute top-1/2 left-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-foreground hover:bg-white"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next photo"
                    className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-foreground hover:bg-white"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>
          )}
          {current && (
            <div className="flex items-center justify-between gap-2 px-1">
              <a href={current.url} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:underline">
                Open full size
              </a>
              {reviewable && status !== "Approved" && (
                <Button size="sm" variant={flags[current.id] ? "default" : "outline"} onClick={() => toggleFlag(current.id)}>
                  {flags[current.id] ? <X /> : <Flag />}
                  {flags[current.id] ? "Unflag" : "Flag for retake"}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reminder for an unfinished survey */}
      <Dialog open={remindOpen} onOpenChange={setRemindOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send a reminder</DialogTitle>
            <DialogDescription>
              Email {customerName} a fresh link to finish their survey, with a list of what is still missing. Their
              old link will stop working.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button disabled={pending} onClick={sendReminder}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Send />} Send reminder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Request retakes */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request better photos</DialogTitle>
            <DialogDescription>
              The customer gets an email with a fresh link to their survey. The {flaggedCount} flagged photo
              {flaggedCount === 1 ? "" : "s"} will be highlighted for retake and removed once they resubmit.
            </DialogDescription>
          </DialogHeader>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            Note to the customer
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="e.g. Please retake the consumer unit with the cover open so we can see the breakers."
            />
          </label>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button disabled={pending} onClick={sendRequest}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Send />} Send request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
