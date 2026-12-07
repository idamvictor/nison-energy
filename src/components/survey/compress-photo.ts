// Shrinks a camera photo in the browser before upload: long edge ≤ 2000px,
// JPEG ~0.82 — typically 300–700KB instead of 3–8MB, so uploads are quick on
// mobile data. createImageBitmap honours EXIF orientation. Falls back to the
// original file if the browser can't decode it (e.g. HEIC outside Safari).

const MAX_EDGE = 2000;
const QUALITY = 0.82;

export type CompressedPhoto = { blob: Blob; width: number; height: number; type: string };

export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#fff"; // PNGs with transparency → white, not black
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    if (!blob) throw new Error("encode failed");
    return { blob, width, height, type: "image/jpeg" };
  } catch {
    return { blob: file, width: 0, height: 0, type: file.type };
  }
}
