import type { Fuel } from "./types";
import type { ScoredModel } from "./catalog";

export const SEGMENT_LABELS: Record<ScoredModel["segment"], string> = { citadine: "Citadine", berline: "Berline", suv: "SUV" };

export interface NewCarFilters {
  priceMin?: number;
  priceMax?: number;
  segment?: ScoredModel["segment"];
  fuel?: Fuel;
  automatic?: boolean;
  bootMin?: number;
  sort?: "note" | "prix-asc" | "prix-desc";
}

export { BUDGETS } from "./budgets";

/**
 * New models matching the filters. A model without a checked price never
 * matches a budget filter: showing it under "less than 150 000" would be a guess.
 */
export function filterModels(models: ScoredModel[], f: NewCarFilters): ScoredModel[] {
  const out = models.filter((m) => {
    const p = m.specs.priceMad;
    if ((f.priceMin !== undefined || f.priceMax !== undefined) && p === null) return false;
    if (f.priceMin !== undefined && p! < f.priceMin) return false;
    if (f.priceMax !== undefined && p! > f.priceMax) return false;
    if (f.segment && m.segment !== f.segment) return false;
    if (f.fuel && m.specs.fuel !== f.fuel) return false;
    if (f.automatic && m.specs.gearbox !== "Automatique") return false;
    if (f.bootMin !== undefined && m.specs.bootLitres < f.bootMin) return false;
    return true;
  });
  const price = (m: ScoredModel) => m.specs.priceMad ?? Number.POSITIVE_INFINITY;
  const byScore = (a: ScoredModel, b: ScoredModel) => (b.carmaScore ?? -1) - (a.carmaScore ?? -1);
  return out.sort(f.sort === "prix-asc" ? (a, b) => price(a) - price(b)
    : f.sort === "prix-desc" ? (a, b) => price(b) - price(a) : byScore);
}

/** The best-rated model of a group, or null when none is rated. */
export function bestRated(models: ScoredModel[]): ScoredModel | null {
  return models.filter((m) => m.carmaScore !== null)
    .reduce<ScoredModel | null>((best, m) => (!best || m.carmaScore! > best.carmaScore! ? m : best), null);
}
