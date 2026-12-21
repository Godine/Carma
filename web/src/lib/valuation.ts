/**
 * The Carma valuation ("Cote Carma"): for one model, fit
 *   log(price) = a + b·age + c·(km / 10 000) + d·automatic
 * by least squares on its published listings, then predict. Working on the
 * log means each year or each 10 000 km takes off a percentage, not a fixed
 * amount, which is how cars lose value. The range comes from how far real
 * listings sit from the fit (20th to 80th percentile), so a model with
 * scattered prices gets a wide range, not false precision.
 */

export interface MarketPoint {
  year: number;
  mileageKm: number;
  transmission: "manuelle" | "automatique";
  priceMad: number;
  postedAt?: Date;
}

export interface Fit {
  coef: [number, number, number, number];
  /** Residuals of log(price), sorted. */
  residuals: number[];
  n: number;
  refYear: number;
}

export interface Estimate {
  estimate: number;
  low: number;
  high: number;
  comparables: number;
  confidence: "élevée" | "moyenne" | "faible";
}

/** Below this many listings no estimate is given at all. */
export const MIN_COMPARABLES = 12;

const features = (p: Pick<MarketPoint, "year" | "mileageKm" | "transmission">, refYear: number) =>
  [1, Math.max(0, refYear - p.year), p.mileageKm / 10000, p.transmission === "automatique" ? 1 : 0];

/** Solve (XᵀX + λI)β = Xᵀy by Gaussian elimination. The small λ keeps a column
 *  that never varies (e.g. no automatics at all) from making it singular. */
function leastSquares(X: number[][], y: number[], lambda = 1e-6): number[] {
  const k = X[0].length;
  const A = Array.from({ length: k }, (_, i) => Array.from({ length: k + 1 }, (_, j) => {
    if (j === k) return X.reduce((s, row, r) => s + row[i] * y[r], 0);
    return X.reduce((s, row) => s + row[i] * row[j], 0) + (i === j && i > 0 ? lambda : 0);
  }));
  for (let c = 0; c < k; c++) {
    let p = c;
    for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    if (Math.abs(A[c][c]) < 1e-12) continue;
    for (let r = 0; r < k; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j];
    }
  }
  return A.map((row, i) => (Math.abs(row[i]) < 1e-12 ? 0 : row[k] / row[i]));
}

export function fitModel(points: MarketPoint[], refYear: number): Fit | null {
  if (points.length < MIN_COMPARABLES) return null;
  const X = points.map((p) => features(p, refYear));
  const y = points.map((p) => Math.log(p.priceMad));
  const coef = leastSquares(X, y) as Fit["coef"];
  const residuals = points.map((p, i) => y[i] - predictLog(coef, p, refYear)).sort((a, b) => a - b);
  return { coef, residuals, n: points.length, refYear };
}

function predictLog(coef: Fit["coef"], p: Pick<MarketPoint, "year" | "mileageKm" | "transmission">, refYear: number) {
  return features(p, refYear).reduce((s, x, i) => s + x * coef[i], 0);
}

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

const round500 = (x: number) => Math.round(x / 500) * 500;

export function predict(fit: Fit, car: Pick<MarketPoint, "year" | "mileageKm" | "transmission">): Estimate {
  const centre = predictLog(fit.coef, car, fit.refYear);
  const spread = quantile(fit.residuals, 0.8) - quantile(fit.residuals, 0.2);
  // Further from typical cars (very old, very high mileage) means less data nearby.
  const unusual = car.mileageKm > 250000 || fit.refYear - car.year > 15;
  const confidence: Estimate["confidence"] =
    unusual || fit.n < 25 || spread > 0.4 ? "faible" : fit.n >= 40 && spread < 0.2 ? "élevée" : "moyenne";
  return {
    estimate: round500(Math.exp(centre)),
    low: round500(Math.exp(centre + quantile(fit.residuals, 0.2))),
    high: round500(Math.exp(centre + quantile(fit.residuals, 0.8))),
    comparables: fit.n,
    confidence,
  };
}

export type DealRating = "bonne-affaire" | "prix-correct" | "au-dessus";

/** How an asking price compares with the estimate for the same car. */
export function dealRating(priceMad: number, estimate: number): { rating: DealRating; gapPct: number } {
  const gapPct = Math.round((priceMad / estimate - 1) * 100);
  const rating: DealRating = gapPct <= -8 ? "bonne-affaire" : gapPct >= 8 ? "au-dessus" : "prix-correct";
  return { rating, gapPct };
}

export const DEAL_LABELS: Record<DealRating, string> = {
  "bonne-affaire": "Bonne affaire",
  "prix-correct": "Prix correct",
  "au-dessus": "Au-dessus du marché",
};

/**
 * Market index by month: the median of (asking price ÷ fitted value) across
 * all models, × 100. The fits ignore time, so a rising index means listings
 * of the same cars are being priced higher than before.
 */
export function marketIndex(
  byModel: { fit: Fit; points: MarketPoint[] }[],
): { month: string; index: number; listings: number }[] {
  const buckets = new Map<string, number[]>();
  for (const { fit, points } of byModel) {
    for (const p of points) {
      if (!p.postedAt) continue;
      const month = p.postedAt.toISOString().slice(0, 7);
      const ratio = p.priceMad / Math.exp(predictLog(fit.coef, p, fit.refYear));
      (buckets.get(month) ?? buckets.set(month, []).get(month)!).push(ratio);
    }
  }
  return [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, ratios]) => ({
    month,
    index: Math.round(quantile(ratios.sort((a, b) => a - b), 0.5) * 1000) / 10,
    listings: ratios.length,
  }));
}

/** Median asking price per model year, for the market chart. */
export function medianByYear(points: MarketPoint[]): { year: number; median: number; count: number }[] {
  const byYear = new Map<number, number[]>();
  for (const p of points) (byYear.get(p.year) ?? byYear.set(p.year, []).get(p.year)!).push(p.priceMad);
  return [...byYear.entries()].sort(([a], [b]) => a - b)
    .map(([year, prices]) => ({ year, median: round500(quantile(prices.sort((a, b) => a - b), 0.5)), count: prices.length }));
}
