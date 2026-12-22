import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { count, eq, inArray } from "drizzle-orm";
import { createDb, type Db } from "./client";
import { seedSample, syncSampleCatalog } from "./seed-sample";
import * as t from "./schema";

const NOW = new Date("2026-12-21T12:00:00Z");
const PHEV = ["byd-seal-u-dmi", "chery-tiggo-7-csh", "jaecoo-7-shs", "mg-hs-phev"];

let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  const h = await createDb("memory://");
  db = h.db; close = h.close;
  await h.migrate();
}, 60_000);

afterAll(() => close());

const n = async (table: typeof t.listings | typeof t.models) => (await db.select({ n: count() }).from(table))[0].n;

describe("syncing the sample catalogue on deploy", () => {
  it("does nothing on a database that was never seeded", async () => {
    expect(await syncSampleCatalog(db, NOW)).toMatch(/no sample data/);
    expect(await n(t.models)).toBe(0);
  });

  it("adds models missing from an older seed, with their listings, and keeps the rest", async () => {
    await seedSample(db, NOW);
    // An older seed: no plug-in hybrids, and a listing a visitor submitted.
    await db.delete(t.listings).where(inArray(t.listings.family, PHEV));
    await db.delete(t.reviews).where(inArray(t.reviews.modelSlug, PHEV));
    await db.delete(t.models).where(inArray(t.models.slug, PHEV));
    await db.update(t.models).set({ fuel: "essence" }).where(eq(t.models.slug, "toyota-corolla"));
    const before = await n(t.listings);

    expect(await syncSampleCatalog(db, NOW)).toMatch(/synced: 16 models, 24 listings added/);
    expect(await n(t.models)).toBe(16);
    expect(await n(t.listings)).toBe(before + 24);
    const [corolla] = await db.select().from(t.models).where(eq(t.models.slug, "toyota-corolla"));
    expect(corolla.fuel).toBe("hybride");
    const phevReviews = await db.select().from(t.reviews).where(inArray(t.reviews.modelSlug, PHEV));
    expect(phevReviews.length).toBeGreaterThan(10);
  });

  it("is safe to run on every deploy", async () => {
    const before = await n(t.listings);
    expect(await syncSampleCatalog(db, NOW)).toMatch(/0 listings added/);
    expect(await n(t.listings)).toBe(before);
  });

  it("leaves a database with real catalogue rows alone", async () => {
    await db.insert(t.outlets).values({ id: "real", name: "Real", country: "Maroc", scaleMax: 10, scaleLabel: "sur 10", website: "https://example.com" });
    expect(await syncSampleCatalog(db, NOW)).toMatch(/real catalogue rows/);
  });
});
