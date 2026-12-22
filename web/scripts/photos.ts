/**
 * Prepare model photos for the site.
 *
 *   npm run photos -- <folder>
 *
 * The folder holds one photo per model, named by its slug (renault-clio.jpg,
 * kia-sportage.png...), and optionally credits.json: {"renault-clio": "Photo : Renault Group"}, or
 * {"renault-clio": {"credit": "...", "source": "https://...", "author": "...", "license": "CC BY-SA 4.0"}}.
 * Each photo is resized to 1600 px wide, converted to WebP without its
 * metadata, saved to public/cars/, and listed in src/data/car-photos.ts.
 * Photos already listed are kept unless replaced.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { models } from "../src/data/sample";
import { carPhotos, type CarPhotoInfo } from "../src/data/car-photos";

async function main() {
  const dir = process.argv[2];
  if (!dir || !fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error("Usage: npm run photos -- <folder with photos named by model slug>");
  }
  const known = new Set(models.map((m) => m.slug));
  const creditsFile = path.join(dir, "credits.json");
  type Credit = string | Pick<CarPhotoInfo, "credit" | "source" | "author" | "license">;
  const credits: Record<string, Credit> = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, "utf8")) : {};
  const out = path.join(process.cwd(), "public", "cars");
  fs.mkdirSync(out, { recursive: true });

  const manifest: Record<string, CarPhotoInfo> = { ...carPhotos };
  const skipped: string[] = [];
  for (const file of fs.readdirSync(dir).sort()) {
    const m = /^(.+)\.(jpe?g|png|webp|avif)$/i.exec(file);
    if (!m) continue;
    const slug = m[1].toLowerCase();
    if (!known.has(slug)) { skipped.push(file); continue; }
    const target = path.join(out, `${slug}.webp`);
    const info = await sharp(path.join(dir, file)).rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 80 }).toFile(target);
    const { isOpaque } = await sharp(path.join(dir, file)).stats();
    const c = credits[slug];
    const details = typeof c === "object" ? c : { credit: c ?? manifest[slug]?.credit ?? "Photo : constructeur" };
    manifest[slug] = { src: `/cars/${slug}.webp`, width: info.width, height: info.height, ...details,
      ...(isOpaque ? {} : { cutout: true }) };
    console.log(`${file} -> public/cars/${slug}.webp (${info.width}×${info.height}, ${Math.round(info.size / 1024)} Ko)`);
  }
  if (skipped.length) console.log(`Ignored (no model with that slug): ${skipped.join(", ")}`);

  const entries = Object.keys(manifest).sort()
    .map((s) => `  ${JSON.stringify(s)}: ${JSON.stringify(manifest[s])},`).join("\n");
  const src = fs.readFileSync(path.join(process.cwd(), "src/data/car-photos.ts"), "utf8")
    .replace(/export const carPhotos: Record<string, CarPhotoInfo> = \{[\s\S]*?\n?\};/, `export const carPhotos: Record<string, CarPhotoInfo> = {\n${entries}\n};`);
  fs.writeFileSync(path.join(process.cwd(), "src/data/car-photos.ts"), src);
  const missing = [...known].filter((s) => !manifest[s]);
  console.log(missing.length ? `Still without a photo: ${missing.join(", ")}` : "Every model has a photo.");
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
