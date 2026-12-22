import { describe, expect, it } from "vitest";
import { generateListings, rng } from "@/data/sample-market";
import { dealRating, fitModel, marketIndex, medianByYear, MIN_COMPARABLES, predict, quantile, type MarketPoint } from "./valuation";

const REF = 2026;

/** Listings that follow a known rule: −10 %/year, −1.5 %/10 000 km, +8 % automatic. */
function synthetic(n: number, noise: number, seed = 1): MarketPoint[] {
  const r = rng(seed);
  return Array.from({ length: n }, () => {
    const age = Math.floor(r.next() * 10);
    const km = Math.round(age * 14000 + r.next() * 20000);
    const auto = r.next() < 0.4;
    const price = 200000 * Math.exp(-0.1 * age - 0.015 * (km / 10000) + (auto ? 0.08 : 0) + r.normal() * noise);
    return { year: REF - age, mileageKm: km, transmission: auto ? "automatique" : "manuelle", priceMad: Math.round(price) };
  });
}

describe("fitModel and predict", () => {
  it("recovers the depreciation rule from clean data", () => {
    const fit = fitModel(synthetic(200, 0), REF)!;
    expect(fit.coef[0]).toBeCloseTo(Math.log(200000), 3);
    expect(fit.coef[1]).toBeCloseTo(-0.1, 3);
    expect(fit.coef[2]).toBeCloseTo(-0.015, 3);
    expect(fit.coef[3]).toBeCloseTo(0.08, 3);
  });

  it("estimates a car within a range that widens with noisier prices", () => {
    const car = { year: REF - 4, mileageKm: 60000, transmission: "manuelle" as const };
    const truth = 200000 * Math.exp(-0.4 - 0.09);
    const tight = predict(fitModel(synthetic(150, 0.05), REF)!, car);
    const loose = predict(fitModel(synthetic(150, 0.25), REF)!, car);
    expect(Math.abs(tight.estimate / truth - 1)).toBeLessThan(0.03);
    expect(tight.low).toBeLessThan(tight.estimate);
    expect(tight.high).toBeGreaterThan(tight.estimate);
    expect(loose.high - loose.low).toBeGreaterThan(3 * (tight.high - tight.low));
    expect(tight.confidence).toBe("élevée");
    expect(loose.confidence).toBe("faible");
  });

  it("refuses to estimate from too few listings", () => {
    expect(fitModel(synthetic(MIN_COMPARABLES - 1, 0.05), REF)).toBeNull();
    expect(fitModel(synthetic(MIN_COMPARABLES, 0.05), REF)).not.toBeNull();
  });

  it("copes with a model sold only as a manual", () => {
    const manual = synthetic(60, 0.05).map((p) => ({ ...p, transmission: "manuelle" as const }));
    const fit = fitModel(manual, REF)!;
    expect(Number.isFinite(predict(fit, { year: REF - 3, mileageKm: 40000, transmission: "automatique" }).estimate)).toBe(true);
  });

  it("flags unusual cars as low confidence", () => {
    const fit = fitModel(synthetic(150, 0.05), REF)!;
    expect(predict(fit, { year: REF - 3, mileageKm: 300000, transmission: "manuelle" }).confidence).toBe("faible");
  });
});

describe("dealRating", () => {
  it("uses ±8 % around the estimate", () => {
    expect(dealRating(92000, 100000)).toEqual({ rating: "bonne-affaire", gapPct: -8 });
    expect(dealRating(93000, 100000)).toEqual({ rating: "prix-correct", gapPct: -7 });
    expect(dealRating(107000, 100000)).toEqual({ rating: "prix-correct", gapPct: 7 });
    expect(dealRating(108000, 100000)).toEqual({ rating: "au-dessus", gapPct: 8 });
  });
});

describe("helpers", () => {
  it("interpolates quantiles", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([5], 0.8)).toBe(5);
  });

  it("gives the median asking price per year", () => {
    const pts: MarketPoint[] = [100, 120, 140].map((p) => ({ year: 2020, mileageKm: 0, transmission: "manuelle", priceMad: p * 1000 }));
    expect(medianByYear(pts)).toEqual([{ year: 2020, median: 120000, count: 3 }]);
  });
});

describe("on the sample market", () => {
  const now = new Date("2026-12-21T12:00:00Z");
  const listings = generateListings(now);

  it("is the same on every run", () => {
    expect(generateListings(now)).toEqual(listings);
    expect(listings).toHaveLength(12 * 50 + 4 * 6);
  });

  it("shows the market's upward drift in the index", () => {
    const families = [...new Set(listings.map((l) => l.family))]
      .filter((f) => listings.filter((l) => l.family === f).length >= MIN_COMPARABLES);
    const byModel = families.map((f) => {
      const points = listings.filter((l) => l.family === f);
      return { fit: fitModel(points, 2026)!, points };
    });
    const idx = marketIndex(byModel);
    expect(idx.length).toBeGreaterThanOrEqual(4);
    expect(idx[idx.length - 1].index).toBeGreaterThan(idx[0].index);
  });
});
