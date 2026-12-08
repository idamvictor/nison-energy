"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { AlertTriangle, Camera, Check, ImagePlus, LoaderCircle, RotateCcw, X } from "lucide-react";

import { compressPhoto } from "@/components/survey/compress-photo";
import { MAX_PHOTOS_PER_KIND, type PhotoRequest, type SurveyPhotoView } from "@/lib/surveys/types";
import { cn } from "@/lib/utils";

type Pending = { localId: string; preview: string; progress: number; error?: string; file: File };

/** XHR so we get real upload progress for the ring. */
function uploadWithProgress(
  token: string,
  kind: string,
  blob: Blob,
  meta: { width: number; height: number; type: string },
  onProgress: (p: number) => void,
): Promise<SurveyPhotoView> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("kind", kind);
    form.append("width", String(meta.width));
    form.append("height", String(meta.height));
    form.append("file", new File([blob], `photo.${meta.type === "image/jpeg" ? "jpg" : "img"}`, { type: meta.type }));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/surveys/${token}/photos`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(body.photo);
        else reject(new Error(body.error || "Upload failed."));
      } catch {
        reject(new Error("Upload failed."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error — check your connection."));
    xhr.send(form);
  });
}

export function PhotoCard({
  request,
  photos,
  token,
  index,
  notNeeded,
  locked,
  extra,
  onUploaded,
  onRemoved,
}: {
  request: PhotoRequest;
  photos: SurveyPhotoView[];
  token: string;
  index: number;
  /** e.g. gas bond when there's no gas supply. */
  notNeeded?: boolean;
  locked?: boolean;
  /** Extra control under the instruction (the "no gas" switch). */
  extra?: ReactNode;
  onUploaded: (photo: SurveyPhotoView) => void;
  onRemoved: (id: string) => void;
}) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

  const good = photos.filter((p) => !p.flagged);
  const flagged = photos.filter((p) => p.flagged);
  const done = good.length > 0;
  const needsRetake = flagged.length > 0 && !done;
  const full = good.length + pending.length >= MAX_PHOTOS_PER_KIND;

  async function upload(item: Pending, attempt = 1): Promise<void> {
    try {
      const compressed = await compressPhoto(item.file);
      const photo = await uploadWithProgress(token, request.kind, compressed.blob, compressed, (p) =>
        setPending((list) => list.map((x) => (x.localId === item.localId ? { ...x, progress: p } : x))),
      );
      setPending((list) => list.filter((x) => x.localId !== item.localId));
      URL.revokeObjectURL(item.preview);
      onUploaded(photo);
    } catch (err) {
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
        return upload(item, attempt + 1);
      }
      setPending((list) =>
        list.map((x) => (x.localId === item.localId ? { ...x, error: (err as Error).message, progress: 0 } : x)),
      );
    }
  }

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PHOTOS_PER_KIND - good.length - pending.length;
    const items = Array.from(files)
      .filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name))
      .slice(0, Math.max(0, room))
      .map((file) => ({ localId: crypto.randomUUID(), preview: URL.createObjectURL(file), progress: 0, file }));
    setPending((list) => [...list, ...items]);
    items.forEach((item) => void upload(item));
  }

  async function remove(id: string) {
    setRemoving(id);
    const res = await fetch(`/api/surveys/${token}/photos/${id}`, { method: "DELETE" }).catch(() => null);
    setRemoving(null);
    if (res?.ok) onRemoved(id);
  }

  const status = notNeeded
    ? { label: "Not needed", tone: "muted" }
    : needsRetake
      ? { label: "Retake needed", tone: "warn" }
      : done
        ? { label: good.length > 1 ? `${good.length} added` : "Added", tone: "done" }
        : request.required
          ? { label: "Required", tone: "todo" }
          : { label: "Optional", tone: "muted" };

  return (
    <article
      className={cn(
        "deal-reveal grid gap-0 border bg-white sm:grid-cols-[minmax(0,240px)_1fr]",
        needsRetake ? "border-accent ring-1 ring-accent" : "border-[var(--deal-line)]",
        notNeeded && "opacity-70",
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Example */}
      <div className="relative aspect-[4/3] bg-[var(--deal-wash)] sm:aspect-auto sm:min-h-[200px]">
        {request.example ? (
          <>
            <Image src={request.example} alt={request.exampleAlt ?? ""} fill sizes="(min-width: 640px) 240px, 100vw"
              className={request.example.endsWith(".svg") ? "object-contain p-3 pt-9" : "object-cover"}
            />
            <span className="absolute top-2 left-2 bg-ink px-2 py-1 font-mono text-[10px] tracking-[0.12em] text-white uppercase">Example</span>
          </>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center text-muted-foreground">
            <ImagePlus className="size-8" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground">{String(index + 1).padStart(2, "0")}</p>
            <h3 className="font-heading text-[17px] leading-snug font-semibold text-foreground">{request.title}</h3>
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1 px-2 py-1 text-[11px] font-bold tracking-[0.04em] uppercase",
              status.tone === "done" && "bg-success/12 text-success",
              status.tone === "warn" && "bg-accent/12 text-accent-strong",
              status.tone === "todo" && "bg-foreground text-background",
              status.tone === "muted" && "bg-[var(--deal-wash)] text-muted-foreground",
            )}
          >
            {status.tone === "done" && <Check key="ok" className="deal-check-in size-3.5" strokeWidth={3} />}
            {status.tone === "warn" && <AlertTriangle className="size-3.5" />}
            {status.label}
          </span>
        </div>
        <p className="text-[13.5px] leading-snug text-muted-foreground">{request.instruction}</p>
        {extra}

        {(photos.length > 0 || pending.length > 0) && (
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {photos.map((p) => (
              <li key={p.id} className="deal-pop relative aspect-square overflow-hidden bg-[var(--deal-wash)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- private, token-gated URL; no optimiser */}
                <img src={p.url} alt="" className={cn("size-full object-cover", p.flagged && "opacity-50 grayscale")} />
                {p.flagged && (
                  <span className="absolute inset-x-0 bottom-0 bg-accent px-1 py-0.5 text-center text-[10px] font-bold text-accent-foreground">
                    RETAKE
                  </span>
                )}
                {!locked && (
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    disabled={removing === p.id}
                    aria-label="Remove photo"
                    className="absolute top-1 right-1 grid size-6 place-items-center bg-ink/80 text-white hover:bg-ink"
                  >
                    {removing === p.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
                  </button>
                )}
              </li>
            ))}
            {pending.map((p) => (
              <li key={p.localId} className="relative aspect-square overflow-hidden bg-[var(--deal-wash)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={p.preview} alt="" className="size-full object-cover opacity-60" />
                <span className="absolute inset-0 grid place-items-center">
                  {p.error ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPending((list) => list.map((x) => (x.localId === p.localId ? { ...x, error: undefined } : x)));
                        void upload(p);
                      }}
                      className="grid size-8 place-items-center bg-accent text-accent-foreground"
                      aria-label="Retry upload"
                      title={p.error}
                    >
                      <RotateCcw className="size-4" />
                    </button>
                  ) : (
                    <ProgressRing value={p.progress} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {pending.some((p) => p.error) && (
          <p className="text-xs font-medium text-destructive">{pending.find((p) => p.error)?.error} Tap ↻ to retry.</p>
        )}

        {!locked && !notNeeded && (
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={full}
              onClick={() => cameraRef.current?.click()}
              className="deal-press hidden h-11 items-center gap-2 bg-foreground px-4 text-sm font-semibold text-background transition-colors hover:bg-foreground/85 disabled:opacity-40 [@media(pointer:coarse)]:inline-flex"
            >
              <Camera className="size-4" /> {done || needsRetake ? "Take another" : "Take photo"}
            </button>
            <button
              type="button"
              disabled={full}
              onClick={() => fileRef.current?.click()}
              className="deal-press inline-flex h-11 items-center gap-2 bg-foreground px-4 text-sm font-semibold text-background transition-colors hover:bg-foreground/85 disabled:opacity-40 [@media(pointer:coarse)]:bg-white [@media(pointer:coarse)]:text-foreground [@media(pointer:coarse)]:ring-1 [@media(pointer:coarse)]:ring-[var(--deal-line-strong)] [@media(pointer:coarse)]:ring-inset [@media(pointer:coarse)]:hover:ring-foreground"
            >
              <ImagePlus className="size-4" /> Upload
            </button>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            <input ref={fileRef} type="file" accept="image/*" multiple={request.multiple} hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </div>
        )}
      </div>
    </article>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 13;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 32 32" className="size-9 -rotate-90" aria-label={`Uploading ${Math.round(value * 100)}%`}>
      <circle cx="16" cy="16" r={r} fill="rgb(255 255 255 / 0.85)" stroke="rgb(0 0 0 / 0.12)" strokeWidth="3" />
      <circle
        cx="16"
        cy="16"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.max(0.06, value))}
        className="transition-[stroke-dashoffset] duration-200"
      />
    </svg>
  );
}
