import { describe, expect, it } from "vitest";
import { bestRated, filterModels } from "./new-cars";
import type { ScoredModel } from "./catalog";

const m = (slug: string, o: { price?: number | null; segment?: ScoredModel["segment"]; fuel?: ScoredModel["specs"]["fuel"];
  gearbox?: string; boot?: number; score?: number | null }): ScoredModel => ({
  slug, make: "X", name: slug, version: "", segment: o.segment ?? "suv", pros: [], cons: [],
  specs: { engine: "", powerHp: 100, gearbox: o.gearbox ?? "Manuelle", bootLitres: o.boot ?? 400, fuel: o.fuel ?? "essence",
    electricRangeKm: null, euroNcapStars: null, euroNcapYear: null, priceMad: o.price === undefined ? 200000 : o.price, warranty: null },
  carmaScore: o.score === undefined ? 70 : o.score, reviews: [],
} as unknown as ScoredModel);

const cars = [
  m("cheap", { price: 129900, segment: "citadine", score: 73 }),
  m("phev", { price: 299900, fuel: "hybride_rechargeable", gearbox: "Automatique", boot: 500, score: 76 }),
  m("unpriced", { price: null, score: 90 }),
  m("unrated", { price: 250000, score: null }),
];

describe("filterModels", () => {
  it("keeps models inside the budget, never unpriced ones", () => {
    expect(filterModels(cars, { priceMax: 150000 }).map((c) => c.slug)).toEqual(["cheap"]);
    expect(filterModels(cars, { priceMin: 250000, priceMax: 350000 }).map((c) => c.slug)).toEqual(["phev", "unrated"]);
  });

  it("filters by type, energy, gearbox and boot", () => {
    expect(filterModels(cars, { fuel: "hybride_rechargeable" }).map((c) => c.slug)).toEqual(["phev"]);
    expect(filterModels(cars, { automatic: true, bootMin: 450, segment: "suv" }).map((c) => c.slug)).toEqual(["phev"]);
  });

  it("sorts by score by default, unrated last, or by price with unpriced last", () => {
    expect(filterModels(cars, {}).map((c) => c.slug)).toEqual(["unpriced", "phev", "cheap", "unrated"]);
    expect(filterModels(cars, { sort: "prix-asc" }).map((c) => c.slug)).toEqual(["cheap", "unrated", "phev", "unpriced"]);
  });
});

describe("bestRated", () => {
  it("picks the highest score and ignores unrated models", () => {
    expect(bestRated(cars)?.slug).toBe("unpriced");
    expect(bestRated([cars[3]])).toBeNull();
  });
});
