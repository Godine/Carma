import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@/db/client";
import * as t from "@/db/schema";
import { seedSample } from "@/db/seed-sample";
import { getModel } from "@/lib/catalog";
import { importCsv, type ImportFiles } from "./run";

// Invented outlets on example.com: tests must not put words in real publications' mouths.
const OUTLETS = `id;name;country;scale_max;scale_label;website
test-a;Test Outlet A;France;20;sur 20;https://a.example.com
test-b;Test Outlet B;Royaume-Uni;5;étoiles sur 5;https://b.example.com
`;
const MODELS = `slug;make;name;version;segment;engine;power_hp;gearbox;boot_litres;euro_ncap_stars;euro_ncap_year;price_mad;price_checked_on;warranty;pros;cons
renault-clio;Renault;Clio;TCe 90;citadine;1.0 turbo essence;90;Manuelle;391;5;2019;;;;Confort | Coffre;Prix
dacia-sandero;Dacia;Sandero;TCe 90;citadine;1.0 turbo essence;90;Manuelle;328;2;2021;139 900;01/12/2026;3 ans;Prix;Sécurité
`;
const REVIEWS = `outlet_id;model_slug;score;url;published_on
test-a;renault-clio;16;https://a.example.com/clio;2025-03-01
test-b;renault-clio;4,5;https://b.example.com/clio;12/04/2025
test-a;dacia-sandero;14;https://a.example.com/sandero;2025-05-20
`;

const enc = (s: string) => new TextEncoder().encode(s);
const files = (o?: string, m?: string, r?: string): ImportFiles => ({
  ...(o && { outlets: { name: "outlets.csv", bytes: enc(o) } }),
  ...(m && { models: { name: "models.csv", bytes: enc(m) } }),
  ...(r && { reviews: { name: "reviews.csv", bytes: enc(r) } }),
});

let db: Db;
let close: () => Promise<void>;
const count = async () => (await db.select().from(t.reviews)).length;

beforeEach(async () => {
  const h = await createDb("memory://");
  ({ db, close } = h);
  await h.migrate();
}, 30_000);
afterEach(() => close());

describe("importCsv", () => {
  it("writes nothing on a dry run, but reports what would happen", async () => {
    const res = await importCsv(db, files(OUTLETS, MODELS, REVIEWS), { dryRun: true });
    expect(res).toMatchObject({ ok: true, dryRun: true, importId: null });
    if (!res.ok) return;
    expect(res.reviews.added).toHaveLength(3);
    expect(await count()).toBe(0);
    expect(await db.select().from(t.imports)).toHaveLength(0);
  });

  it("imports, scores and records where each row came from", async () => {
    const res = await importCsv(db, files(OUTLETS, MODELS, REVIEWS), { dryRun: false });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const clio = await getModel("renault-clio", db);
    expect(clio?.carmaScore).toBe(85); // 16/20 = 80, 4.5/5 = 90
    expect((await getModel("dacia-sandero", db))?.specs.priceMad).toBe(139900);
    const [run] = await db.select().from(t.imports);
    expect(run.id).toBe(res.importId);
    expect(run.summary).toMatchObject({ reviews: { added: 3, changed: 0, unchanged: 0 } });
    expect((run.summary as { files: { sha256: string }[] }).files[0].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect((await db.select().from(t.reviews)).every((r) => r.importId === run.id && !r.isSample)).toBe(true);
  });

  it("reports unchanged rows and the old and new value of changed ones", async () => {
    await importCsv(db, files(OUTLETS, MODELS, REVIEWS), { dryRun: false });
    const res = await importCsv(db, files(undefined, undefined, REVIEWS.replace("4,5;", "4;")), { dryRun: false });
    expect(res.ok && res.reviews).toEqual({
      added: [], unchanged: 2, changed: [{ key: "test-b/renault-clio", fields: { score: [4.5, 4] } }],
    });
  });

  it("imports nothing when one row is wrong", async () => {
    const bad = REVIEWS + "test-b;dacia-sandero;6;https://b.example.com/s;2025-01-01\n";
    const res = await importCsv(db, files(OUTLETS, MODELS, bad), { dryRun: false });
    expect(res).toEqual({ ok: false, errors: ["reviews.csv line 5: score 6 is above test-b's scale of 5"] });
    expect(await db.select().from(t.outlets)).toHaveLength(0);
  });

  it("rolls back everything when the database itself refuses", async () => {
    await importCsv(db, files(OUTLETS, MODELS, REVIEWS), { dryRun: false });
    // Lowering test-a to /10 would leave its 16/20 and 14/20 above the scale.
    const lowered = OUTLETS.replace("test-a;Test Outlet A;France;20;sur 20", "test-a;Test Outlet A;France;10;sur 10")
      .replace("Test Outlet B", "Renamed B");
    const res = await importCsv(db, files(lowered), { dryRun: false });
    expect(res.ok).toBe(false);
    expect(!res.ok && res.errors[0]).toMatch(/above the new scale max/);
    const outlets = await db.select().from(t.outlets);
    expect(outlets.find((o) => o.id === "test-b")?.name).toBe("Test Outlet B");
    expect(await db.select().from(t.imports)).toHaveLength(1);
  });

  it("never mixes real and sample data", async () => {
    await seedSample(db);
    const res = await importCsv(db, files(OUTLETS), { dryRun: true });
    expect(!res.ok && res.errors[0]).toMatch(/db:clear-sample/);

    const fresh = await createDb("memory://");
    await fresh.migrate();
    await importCsv(fresh.db, files(OUTLETS), { dryRun: false });
    await expect(seedSample(fresh.db)).rejects.toThrow(/real data/);
    await fresh.close();
  }, 30_000);

  it("refuses an empty call", async () => {
    expect(await importCsv(db, {}, { dryRun: true })).toEqual({ ok: false, errors: ["No file to import."] });
  });
});

describe("database rules for real rows", () => {
  it("requires a source link and date on real reviews, and a website on real outlets", async () => {
    await importCsv(db, files(OUTLETS, MODELS), { dryRun: false });
    await expect(db.insert(t.reviews).values({ outletId: "test-a", modelSlug: "renault-clio", score: 15 })).rejects.toThrow();
    await expect(db.insert(t.outlets).values({ id: "x", name: "X", country: "FR", scaleMax: 5, scaleLabel: "/5" })).rejects.toThrow();
    await expect(db.update(t.models).set({ priceMad: 100000, priceCheckedOn: null })).rejects.toThrow();
  });
});
