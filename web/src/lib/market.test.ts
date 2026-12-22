import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createDb, type Db } from "@/db/client";
import { seedSample } from "@/db/seed-sample";
import * as t from "@/db/schema";
import {
  createLead, createListing, getListing, listFamilies, listLeads, moderateListing, pendingListings,
  searchListings, valuate, PAGE_SIZE,
} from "./market";
import { generateDrafts, listPosts } from "./social";

let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  const h = await createDb("memory://");
  db = h.db;
  close = h.close;
  await h.migrate();
  await seedSample(db, new Date("2026-12-21T12:00:00Z"));
}, 60_000);

afterAll(() => close());

describe("used-car market on the database", () => {
  it("lists every model that has published listings", async () => {
    const fams = await listFamilies(db);
    expect(fams).toHaveLength(16);
    // The plug-in hybrids are recent: a few listings each, too few for a cote.
    const recent = new Set(["byd-seal-u-dmi", "chery-tiggo-7-csh", "jaecoo-7-shs", "mg-hs-phev"]);
    expect(fams.filter((f) => !recent.has(f.family)).every((f) => f.listings > 30)).toBe(true);
    expect(fams.filter((f) => recent.has(f.family)).every((f) => f.listings > 0 && f.listings < 12)).toBe(true);
  });

  it("filters, pages and rates listings without exposing seller contacts", async () => {
    const res = await searchListings({ family: "renault-clio", priceMax: 150000 }, db);
    expect(res.total).toBeGreaterThan(0);
    expect(res.items.length).toBeLessThanOrEqual(PAGE_SIZE);
    for (const l of res.items) {
      expect(l.family).toBe("renault-clio");
      expect(l.priceMad).toBeLessThanOrEqual(150000);
      expect(l.estimate).not.toBeNull();
      expect(l).not.toHaveProperty("sellerPhone");
    }
  });

  it("keeps only good deals when asked, best first", async () => {
    const { items } = await searchListings({ dealsOnly: true, sort: "affaire" }, db);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((i) => i.deal?.rating === "bonne-affaire")).toBe(true);
    expect(items[0].deal!.gapPct).toBeLessThanOrEqual(items.at(-1)!.deal!.gapPct);
  });

  it("values a car from its model's listings", async () => {
    const v = await valuate("dacia-sandero", { year: 2022, mileageKm: 60000, transmission: "manuelle" }, db);
    expect(v?.estimate?.estimate).toBeGreaterThan(60000);
    expect(v?.estimate?.estimate).toBeLessThan(129900);
    expect(v!.estimate!.low).toBeLessThan(v!.estimate!.high);
    expect(await valuate("nope", { year: 2022, mileageKm: 1, transmission: "manuelle" }, db)).toBeNull();
  });

  it("hides a new listing until it is approved", async () => {
    const id = await createListing({
      family: "dacia-sandero", make: "Dacia", model: "Sandero", version: null, year: 2021, mileageKm: 70000,
      fuel: "diesel", transmission: "manuelle", city: "Rabat", priceMad: 99000, description: null,
      sellerName: "Test", sellerPhone: "0600000099", sellerEmail: null,
    }, db);
    expect(await getListing(id, db)).toBeNull();
    expect((await pendingListings(db)).map((l) => l.id)).toContain(id);
    await moderateListing(id, "published", db);
    const got = await getListing(id, db);
    expect(got?.listing.priceMad).toBe(99000);
    expect(got?.similar.length).toBe(4);
    // A decision is final: a published listing cannot be sent back to rejected.
    await moderateListing(id, "rejected", db);
    expect(await getListing(id, db)).not.toBeNull();
  });

  it("records leads with consent time and the car they are about", async () => {
    const before = (await listLeads(undefined, db)).length;
    await createLead({ kind: "offre_neuf", modelSlug: "renault-clio", listingId: null, name: "A", phone: "0600000000", email: null, city: null, message: null }, db);
    const all = await listLeads(undefined, db);
    expect(all).toHaveLength(before + 1);
    expect(all[0].lead.consentAt).toBeInstanceOf(Date);
    expect(all[0].model?.name).toBe("Clio");
  });
});

describe("an empty market", () => {
  it("searches, values and trends without any listing", async () => {
    const h = await createDb("memory://");
    try {
      await h.migrate();
      expect(await searchListings({}, h.db)).toEqual({ items: [], total: 0, page: 1, pages: 1 });
      expect((await searchListings({ dealsOnly: true, sort: "affaire" }, h.db)).items).toEqual([]);
      expect(await listFamilies(h.db)).toEqual([]);
      expect(await getListing(1, h.db)).toBeNull();
    } finally {
      await h.close();
    }
  }, 30_000);
});

describe("social drafts", () => {
  it("seeds drafts for every kind and platform, all waiting for approval", async () => {
    const posts = await listPosts(undefined, db);
    expect(posts).toHaveLength(12);
    expect(posts.every((p) => p.status === "brouillon")).toBe(true);
    expect(new Set(posts.map((p) => p.kind))).toEqual(new Set(["comparatif", "critique", "bonne-affaire", "cote-du-mois"]));
  });

  it("writes posts from the data, with a link back to the site", async () => {
    const drafts = await generateDrafts("https://example.test/", db, ["bonne-affaire"]);
    expect(drafts.map((d) => d.platform)).toEqual(["instagram", "facebook", "tiktok"]);
    expect(drafts[0].link).toMatch(/^https:\/\/example\.test\/occasion\/\d+$/);
    expect(drafts[2].body).toMatch(/^ACCROCHE/);
    const rows = await db.select().from(t.listings).where(eq(t.listings.status, "published"));
    expect(rows.length).toBeGreaterThan(500);
  });
});
