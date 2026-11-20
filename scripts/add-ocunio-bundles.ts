/**
 * One-off (2026-11-20): add the 4 packs from the client's "Ocunio Bundles.docx"
 * to Cables ▸ EV Ultra Install Kit. Copy is word for word from
 * scripts/data/ocunio-bundles.json (extracted programmatically from the doc);
 * the doc's 3rd heading repeats "Ohme Home Pro", so that pack uses the name its
 * own description gives: "The Complete Ohme ePod Installer Pack".
 *
 * Price stored = the doc's "Inc VAT" figure. The Hypervolt pack is 9 rows in
 * one variantGroup — the charger's tethered cable length (5m / 7.5m / 10m, sets
 * the price) × colour (Black / White / Space Grey). Each colour's gallery is the
 * doc photo, then the site's existing Hypervolt Home Pro 3 photo in that colour.
 *
 *   npx tsx scripts/add-ocunio-bundles.ts <docx word/media dir>            # dry run
 *   npx tsx scripts/add-ocunio-bundles.ts <docx word/media dir> --commit   # apply
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

import { prisma } from "../src/lib/db";
import { cableAttrsToFilters } from "../src/lib/catalog/cable-attrs";

type Spec = { label: string; value: string };
type Pack = {
  name: string;
  sku: string;
  image: string;
  incVat?: string;
  description: string[];
  features: string[];
  specs: Spec[];
  variantGroup?: string;
  lengths?: { length: string; incVat: string }[];
  colours?: { colour: string; chargerSku: string }[];
};

const COMMIT = process.argv.includes("--commit");
const mediaDir = process.argv.slice(2).find((a) => !a.startsWith("--"));
const data = JSON.parse(readFileSync(join(__dirname, "data", "ocunio-bundles.json"), "utf8")) as {
  brand: string;
  packs: Pack[];
};

// Same rule as the admin form's slugify(), so a later Save keeps the URL.
const slugify = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function s3(): S3Client {
  const { S3_ENDPOINT: endpoint, S3_ACCESS_KEY_ID: accessKeyId, S3_SECRET_ACCESS_KEY: secretAccessKey } = process.env;
  if (!endpoint || !accessKeyId || !secretAccessKey) throw new Error("S3 env vars are not set");
  return new S3Client({ endpoint, region: process.env.S3_REGION || "auto", credentials: { accessKeyId, secretAccessKey } });
}

type Row = {
  id: string;
  name: string;
  tagline: string | null;
  sku: string;
  colour: string;
  price: number;
  length?: string;
  variantGroup: string | null;
  image: string;
  extraImage?: string;
  pack: Pack;
};

async function main() {
  if (!mediaDir || !existsSync(mediaDir)) throw new Error("Pass the docx's extracted word/media folder");

  const rows: Row[] = [];
  for (const pack of data.packs) {
    if (!existsSync(join(mediaDir, pack.image))) throw new Error(`${pack.sku}: missing image ${pack.image}`);
    if (!pack.variantGroup) {
      rows.push({
        id: slugify(pack.name),
        name: pack.name,
        tagline: null,
        sku: pack.sku,
        colour: "",
        price: Number(pack.incVat),
        variantGroup: null,
        image: pack.image,
        pack,
      });
      continue;
    }
    for (const { length, incVat } of pack.lengths!) {
      for (const { colour, chargerSku } of pack.colours!) {
        const charger = await prisma.product.findFirst({ where: { sku: chargerSku }, select: { cardImage: true, colour: true } });
        if (!charger?.cardImage || charger.colour !== colour) throw new Error(`No ${colour} Hypervolt photo on ${chargerSku}`);
        const name = `${pack.name} – ${length} – ${colour}`;
        rows.push({
          id: slugify(name),
          name,
          tagline: pack.name,
          sku: `${pack.sku}-${length}-${colour.replace(/\s+/g, "")}`,
          colour,
          price: Number(incVat),
          length,
          variantGroup: pack.variantGroup,
          image: pack.image,
          extraImage: charger.cardImage,
          pack,
        });
      }
    }
  }

  const clash = await prisma.product.findMany({
    where: { OR: [{ id: { in: rows.map((r) => r.id) } }, { sku: { in: rows.map((r) => r.sku) } }] },
    select: { id: true, sku: true },
  });
  if (clash.length) throw new Error(`Already exist (nothing changed): ${clash.map((c) => `${c.sku} ${c.id}`).join(", ")}`);

  const last = await prisma.product.aggregate({ where: { category: "Cable" }, _max: { sortOrder: true } });
  let sort = (last._max.sortOrder ?? 0) + 1;
  for (const r of rows) {
    console.log(
      `CREATE ${r.sku.padEnd(32)} £${r.price.toFixed(2)} inc (£${(r.price / 1.2).toFixed(2)} ex)  img=${r.image}` +
        `${r.extraImage ? `+${r.extraImage}` : ""}\n       /cables/${r.id}`,
    );
  }
  if (!COMMIT) {
    console.log(`Dry run (${rows.length} rows) — pass --commit to upload images and create them.`);
    return;
  }

  const client = s3();
  const uploaded = new Map<string, string>();
  for (const f of new Set(rows.map((r) => r.image))) {
    const body = await sharp(join(mediaDir, f)).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer();
    const key = `uploads/${randomUUID()}.jpg`;
    await client.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, Body: body, ContentType: "image/jpeg" }));
    uploaded.set(f, `/api/media/${key}`);
    console.log(`Uploaded ${f} → ${uploaded.get(f)}`);
  }

  // One create at a time (a single transaction times out on the remote DB).
  for (const r of rows) {
    const gallery = [uploaded.get(r.image)!, ...(r.extraImage ? [r.extraImage] : [])];
    await prisma.product.create({
      data: {
        id: r.id,
        category: "Cable",
        name: r.name,
        brand: data.brand,
        sku: r.sku,
        colour: r.colour,
        cardImage: gallery[0],
        gallery,
        tagline: r.tagline,
        variantGroup: r.variantGroup,
        warranty: null,
        filters: cableAttrsToFilters({ type: "EV Ultra Install Kit", length: r.length }),
        active: true,
        featured: false,
        sortOrder: sort++,
        price: r.price,
        description: r.pack.description,
        features: r.pack.features,
        specs: r.pack.specs,
      },
    });
    console.log(`Created ${r.id}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
