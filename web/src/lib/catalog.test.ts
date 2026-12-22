import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { createDb, type Db } from "@/db/client";
import { seedSample } from "@/db/seed-sample";
import * as t from "@/db/schema";
import { getModel, getModels, isSampleData, listModels, listOutlets, segmentRank, similarModels } from "./catalog";

let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  const h = await createDb("memory://");
  db = h.db;
  close = h.close;
  await h.migrate();
  await seedSample(db);
  await seedSample(db); // seeding twice must not duplicate anything
}, 30_000);

afterAll(() => close());

describe("catalog on the database", () => {
  it("loads every sample model and outlet once", async () => {
    expect((await listModels(db)).map((m) => m.slug).sort())
      .toEqual([
        "byd-seal-u-dmi", "chery-tiggo-7-csh", "dacia-duster", "dacia-logan", "dacia-sandero", "hyundai-accent",
        "hyundai-i20", "hyundai-tucson", "jaecoo-7-shs", "kia-sportage", "mg-hs-phev", "peugeot-208", "peugeot-3008",
        "renault-clio", "skoda-octavia", "toyota-corolla",
      ]);
    expect(await listOutlets(db)).toHaveLength(5);
  });

  it("computes the Carma scores from stored originals", async () => {
    const all = Object.fromEntries((await listModels(db)).map((m) => [m.slug, m.carmaScore]));
    const scores = Object.fromEntries(["dacia-sandero", "renault-clio", "peugeot-208", "hyundai-i20"].map((s) => [s, all[s]]));
    expect(scores).toEqual({ "dacia-sandero": 73, "renault-clio": 82, "peugeot-208": 80, "hyundai-i20": 74 });
  });

  it("keeps a model's reviews with French originals", async () => {
    const clio = await getModel("renault-clio", db);
    expect(clio?.reviews).toHaveLength(5);
    expect(clio?.reviews.find((r) => r.outlet.id === "mag-d")?.original).toBe("16/20");
    expect(clio?.specs.bootLitres).toBe(391);
    expect(clio?.pros.length).toBeGreaterThan(0);
  });

  it("returns null for an unknown model", async () => {
    expect(await getModel("tesla-roadster", db)).toBeNull();
  });

  it("keeps the asked order and drops unknown and repeated slugs", async () => {
    const got = await getModels(["peugeot-208", "nope", "dacia-sandero", "peugeot-208"], db);
    expect(got.map((m) => m.slug)).toEqual(["peugeot-208", "dacia-sandero"]);
    expect(await getModels([], db)).toEqual([]);
  });

  it("ranks within the segment and lists the peers", async () => {
    expect(await segmentRank("renault-clio", db)).toEqual({ rank: 1, of: 4 });
    expect(await segmentRank("dacia-sandero", db)).toEqual({ rank: 4, of: 4 });
    expect(await segmentRank("nope", db)).toBeNull();
    expect((await similarModels("renault-clio", db)).map((m) => m.slug)).not.toContain("renault-clio");
    expect(await similarModels("renault-clio", db)).toHaveLength(3);
  });

  it("reports sample data while sample rows exist", async () => {
    expect(await isSampleData(db)).toBe(true);
  });
});

describe("database constraints", () => {
  const review = { outletId: "mag-b", modelSlug: "renault-clio", score: 4 };

  it("rejects a score above the outlet's scale", async () => {
    await expectDbError(db.insert(t.reviews).values({ ...review, modelSlug: "peugeot-208", score: 6 })
      .onConflictDoUpdate({ target: [t.reviews.outletId, t.reviews.modelSlug], set: { score: 6 } }),
      /exceeds the scale of outlet mag-b/);
  });

  it("rejects a second review of the same model by the same outlet", async () => {
    await expect(db.insert(t.reviews).values(review)).rejects.toThrow();
  });

  it("rejects a review of an unknown model or outlet", async () => {
    await expect(db.insert(t.reviews).values({ ...review, modelSlug: "nope" })).rejects.toThrow();
    await expect(db.insert(t.reviews).values({ ...review, outletId: "nope" })).rejects.toThrow();
  });

  it("rejects negative scores, impossible NCAP stars and non-positive prices", async () => {
    await expect(db.update(t.reviews).set({ score: -1 }).where(sqlPair("mag-a", "renault-clio"))).rejects.toThrow();
    await expect(db.update(t.models).set({ euroNcapStars: 6 })).rejects.toThrow();
    await expect(db.update(t.models).set({ priceMad: 0 })).rejects.toThrow();
  });

  it("will not delete an outlet that still has reviews", async () => {
    await expectDbError(db.delete(t.outlets), /foreign key/);
  });
});


function sqlPair(outletId: string, modelSlug: string) {
  return and(eq(t.reviews.outletId, outletId), eq(t.reviews.modelSlug, modelSlug));
}

/** Drizzle wraps driver errors; the database's own message is in `cause`. */
async function expectDbError(query: PromiseLike<unknown>, pattern: RegExp) {
  const err = await Promise.resolve(query).then(() => null, (e: unknown) => e);
  expect(err).toBeInstanceOf(Error);
  expect(String((err as Error & { cause?: Error }).cause?.message)).toMatch(pattern);
}
