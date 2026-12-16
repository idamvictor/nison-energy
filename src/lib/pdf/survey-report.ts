// Downloadable A4 report of one virtual home survey (details + every photo),
// drawn server-side with jsPDF for /api/admin/surveys/[id]/pdf. Colours and
// header follow the order invoice (src/lib/pdf/order-invoice.ts).

import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { getSurveyPhotoStream } from "@/lib/media/queries";
import { pdfText } from "@/lib/pdf/quote-pdf";
import type { SurveyWithPhotos } from "@/lib/surveys/queries";
import { CABLE_OPTIONS, PARKING_OPTIONS, formatMpan, photoRequests, type Parking } from "@/lib/surveys/types";

const INK = "#0b1418";
const CYAN = "#0280a3";
const ORANGE = "#f2861f";
const MUTED = "#5b6b72";
const SHADE = "#eef8fb";
const BORDER = "#dbe5e9";

const MARGIN = 16; // mm
const PAGE_W = 210;
const PAGE_H = 297;
const RIGHT = PAGE_W - MARGIN;
const CONTENT_W = RIGHT - MARGIN;
const BOTTOM = PAGE_H - 18;

const fmtDateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  }).format(d);

let logoCache: string | null | undefined;
async function logoDataUrl(): Promise<string | null> {
  if (logoCache !== undefined) return logoCache;
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", "ocunio-energy-logo.png"));
    logoCache = `data:image/png;base64,${bytes.toString("base64")}`;
  } catch {
    logoCache = null;
  }
  return logoCache;
}

type LoadedPhoto = { bytes: Uint8Array; format: "JPEG" | "PNG" | "WEBP" } | null;

/** Fetch photos from private storage, a few at a time. */
async function loadPhotos(keys: string[]): Promise<LoadedPhoto[]> {
  const out: LoadedPhoto[] = new Array(keys.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < keys.length) {
      const i = next++;
      try {
        const object = await getSurveyPhotoStream(keys[i]);
        if (!object) continue;
        const bytes = new Uint8Array(await new Response(object.body).arrayBuffer());
        const type = object.contentType.toLowerCase();
        const format = type.includes("png") ? "PNG" : type.includes("webp") ? "WEBP" : "JPEG";
        out[i] = { bytes, format };
      } catch {
        out[i] = null;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, keys.length) }, worker));
  return out;
}

export async function buildSurveyReportPdf(survey: SurveyWithPhotos): Promise<Uint8Array> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const name = `${survey.firstName} ${survey.lastName}`.trim();
  doc.setProperties({ title: `Virtual home survey: ${name}`, creator: "Ocunio Energy" });

  const font = (size: number, style: "normal" | "bold" = "normal", color = INK) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.setTextColor(color);
  };
  const text = (value: string, x: number, y: number, opts?: { align?: "left" | "right" | "center" }) =>
    doc.text(pdfText(value), x, y, opts);

  let y = MARGIN;
  const ensure = (h: number) => {
    if (y + h > BOTTOM) {
      doc.addPage();
      y = MARGIN;
    }
  };
  const heading = (label: string) => {
    ensure(14);
    font(10, "bold", CYAN);
    text(label.toUpperCase(), MARGIN, y);
    y += 2;
    doc.setDrawColor(BORDER);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, y, RIGHT, y);
    y += 5;
  };
  const LABEL_W = 66;
  const row = (label: string, value: string | null | undefined) => {
    const lines: string[] = doc.splitTextToSize(pdfText(value || "-"), CONTENT_W - LABEL_W);
    ensure(lines.length * 4.6 + 1.5);
    font(9.5, "normal", MUTED);
    text(label, MARGIN, y);
    font(9.5, "normal", INK);
    lines.forEach((l, i) => doc.text(l, MARGIN + LABEL_W, y + i * 4.6));
    y += lines.length * 4.6 + 1.5;
  };
  const paragraph = (value: string) => {
    const lines: string[] = doc.splitTextToSize(pdfText(value), CONTENT_W);
    font(9.5, "normal", INK);
    for (const l of lines) {
      ensure(5);
      doc.text(l, MARGIN, y);
      y += 4.6;
    }
    y += 2;
  };

  // ── Header ───────────────────────────────────────────────────────────
  const logo = await logoDataUrl();
  if (logo) doc.addImage(logo, "PNG", MARGIN, y, 39, 13, "logo", "FAST");
  else {
    font(18, "bold", CYAN);
    text("Ocunio Energy", MARGIN, y + 9);
  }
  font(18, "bold", INK);
  text("Virtual Home Survey", RIGHT, y + 7, { align: "right" });
  font(9.5, "normal", MUTED);
  text(`Status: ${survey.status}`, RIGHT, y + 13, { align: "right" });
  text(
    survey.submittedAt ? `Submitted ${fmtDateTime(survey.submittedAt)}` : `Started ${fmtDateTime(survey.createdAt)}`,
    RIGHT,
    y + 17.5,
    { align: "right" },
  );
  if (survey.reviewedAt) text(`Reviewed ${fmtDateTime(survey.reviewedAt)}`, RIGHT, y + 22, { align: "right" });
  y += 27;
  doc.setDrawColor(CYAN);
  doc.setLineWidth(0.8);
  doc.line(MARGIN, y, RIGHT, y);
  y += 9;

  // ── Details ──────────────────────────────────────────────────────────
  const parking = PARKING_OPTIONS.find((p) => p.key === survey.parking);
  const cable = CABLE_OPTIONS.find((c) => c.key === survey.cableRun);
  const address = [survey.address, survey.addressLine2, survey.city, survey.postcode].filter(Boolean).join(", ");

  heading("Customer");
  row("Name", name);
  row("Email", survey.email);
  row("Phone", survey.phone);
  row("Order reference", survey.orderRef);
  y += 3;

  heading("Installation");
  row("Address", address);
  row("Charger", survey.charger);
  row("Parking", parking ? `${parking.title}${parking.eligible ? "" : " (not eligible for the grant)"}` : null);
  row("Cable run", cable ? `${cable.label} · ${cable.note}` : null);
  row("Gas supply", survey.noGas ? "No gas supply" : "Yes");
  row("MPAN", survey.mpan ? formatMpan(survey.mpan) : null);
  y += 3;

  if (survey.notes) {
    heading("Anything else (from the customer)");
    paragraph(survey.notes);
  }
  if (survey.reviewNote) {
    heading("Last note sent to customer");
    paragraph(survey.reviewNote);
  }

  // ── Photo index ──────────────────────────────────────────────────────
  const groups = photoRequests(survey.parking as Parking | null).map((r) => ({
    request: r,
    photos: survey.photos.filter((p) => p.kind === r.kind),
    notNeeded: r.kind === "gas-bond" && survey.noGas,
  }));
  heading("Photos");
  for (const g of groups) {
    const flagged = g.photos.filter((p) => p.flagged).length;
    const status = g.notNeeded
      ? "Not needed (no gas supply)"
      : g.photos.length === 0
        ? g.request.required
          ? "Missing"
          : "None added"
        : `${g.photos.length} photo${g.photos.length === 1 ? "" : "s"}${flagged ? ` · ${flagged} flagged for retake` : ""}`;
    row(g.request.title, status);
  }

  // ── Photo pages ──────────────────────────────────────────────────────
  const ordered = groups.flatMap((g) => g.photos);
  const loaded = await loadPhotos(ordered.map((p) => p.key));
  const loadedById = new Map(ordered.map((p, i) => [p.id, loaded[i]]));

  const GAP = 6;
  const CELL_W = (CONTENT_W - GAP) / 2;
  const MAX_H = 95;
  for (const g of groups) {
    if (g.photos.length === 0) continue;
    doc.addPage();
    y = MARGIN;
    font(14, "bold", INK);
    text(g.request.title, MARGIN, y + 4);
    y += 8;
    font(9, "normal", MUTED);
    const instr: string[] = doc.splitTextToSize(pdfText(g.request.instruction), CONTENT_W);
    instr.forEach((l, i) => doc.text(l, MARGIN, y + i * 4.2));
    y += instr.length * 4.2 + 4;

    for (let i = 0; i < g.photos.length; i += 2) {
      const pair = g.photos.slice(i, i + 2);
      const sizes = pair.map((p) => {
        const ratio = p.width && p.height ? p.height / p.width : 0.75;
        let w = CELL_W;
        let h = w * ratio;
        if (h > MAX_H) {
          h = MAX_H;
          w = h / ratio;
        }
        return { w, h };
      });
      const rowH = Math.max(...sizes.map((s) => s.h)) + 9;
      ensure(rowH);
      pair.forEach((p, j) => {
        const x = MARGIN + j * (CELL_W + GAP);
        const { w, h } = sizes[j];
        const img = loadedById.get(p.id);
        doc.setFillColor(SHADE);
        if (img) {
          try {
            doc.addImage(img.bytes, img.format, x, y, w, h, undefined, "FAST");
          } catch {
            doc.rect(x, y, w, h, "F");
            font(9, "normal", MUTED);
            text("Photo unavailable", x + w / 2, y + h / 2, { align: "center" });
          }
        } else {
          doc.rect(x, y, w, h, "F");
          font(9, "normal", MUTED);
          text("Photo unavailable", x + w / 2, y + h / 2, { align: "center" });
        }
        if (p.flagged) {
          doc.setDrawColor(ORANGE);
          doc.setLineWidth(0.8);
          doc.rect(x, y, w, h);
        }
        font(8.5, "bold", INK);
        text(`Photo ${i + j + 1}`, x, y + h + 4.5);
        if (p.flagged) {
          font(8, "bold", ORANGE);
          text("FLAGGED FOR RETAKE", x + 18, y + h + 4.5);
        }
      });
      y += rowH;
    }
  }

  // ── Footer on every page ─────────────────────────────────────────────
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    font(8, "normal", MUTED);
    text(`Virtual home survey for ${name}`, MARGIN, PAGE_H - 9);
    text(`Page ${p} of ${pages}`, RIGHT, PAGE_H - 9, { align: "right" });
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
