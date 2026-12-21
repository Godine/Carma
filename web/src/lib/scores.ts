import type { Outlet, Review } from "./types";

/** Converts a score on an outlet's own scale to a whole number out of 100. */
export function toHundred(score: number, scaleMax: number): number {
  if (!(scaleMax > 0)) throw new Error(`Invalid scale maximum: ${scaleMax}`);
  if (score < 0 || score > scaleMax) {
    throw new Error(`Score ${score} is outside the scale 0–${scaleMax}`);
  }
  return Math.round((score / scaleMax) * 100);
}

/** Formats a score on its own scale the French way: "4,5/5", "16/20". */
export function formatOriginal(score: number, scaleMax: number): string {
  return `${score.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}/${scaleMax}`;
}

/**
 * Carma score: plain mean of the reviews converted to /100, rounded.
 * Returns null when there is no review, so the page shows "pas encore noté"
 * rather than a misleading zero.
 *
 * Known limit: every review weighs the same whatever its date or outlet.
 */
export function carmaScore(reviews: Review[], outlets: Map<string, Outlet>): number | null {
  const values = reviews.flatMap((r) => {
    const outlet = outlets.get(r.outletId);
    return outlet ? [toHundred(r.score, outlet.scaleMax)] : [];
  });
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/**
 * Indexes of the best values in a row. Ties are all best. Nulls never win.
 * An all-null row, or a row where every present value is equal, has no best
 * when `noBestIfAllEqual` is true.
 */
export function bestIndexes(
  values: (number | null)[],
  { noBestIfAllEqual = false }: { noBestIfAllEqual?: boolean } = {},
): Set<number> {
  const present = values.filter((v): v is number => v !== null);
  if (present.length === 0) return new Set();
  const max = Math.max(...present);
  if (noBestIfAllEqual && present.every((v) => v === max)) return new Set();
  return new Set(values.flatMap((v, i) => (v === max ? [i] : [])));
}

/** 1-based rank of each score, highest first; equal scores share a rank. */
export function ranks(scores: (number | null)[]): (number | null)[] {
  return scores.map((s) =>
    s === null ? null : 1 + scores.filter((o) => o !== null && o > s).length,
  );
}
