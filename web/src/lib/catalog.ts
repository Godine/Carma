/**
 * The only module pages read data through. It serves the sample data for now;
 * swapping in PostgreSQL means reimplementing these functions, not the pages.
 */
import { IS_SAMPLE_DATA, models, outlets, reviews } from "@/data/sample";
import { carmaScore, formatOriginal, ranks, toHundred } from "./scores";
import type { CarModel, Outlet } from "./types";

export const isSampleData = IS_SAMPLE_DATA;

const outletById = new Map(outlets.map((o) => [o.id, o]));

export interface ScoredReview {
  outlet: Outlet;
  outOf100: number;
  original: string;
  url: string | null;
}

export interface ScoredModel extends CarModel {
  carmaScore: number | null;
  reviews: ScoredReview[];
}

function score(model: CarModel): ScoredModel {
  const own = reviews.filter((r) => r.modelSlug === model.slug);
  return {
    ...model,
    carmaScore: carmaScore(own, outletById),
    reviews: own.flatMap((r) => {
      const outlet = outletById.get(r.outletId);
      return outlet
        ? [{ outlet, outOf100: toHundred(r.score, outlet.scaleMax),
             original: formatOriginal(r.score, outlet.scaleMax), url: r.url }]
        : [];
    }),
  };
}

export function listOutlets(): Outlet[] {
  return outlets;
}

export function listModels(): ScoredModel[] {
  return models.map(score);
}

export function getModel(slug: string): ScoredModel | null {
  const m = models.find((x) => x.slug === slug);
  return m ? score(m) : null;
}

/** Models in the order asked; unknown and repeated slugs are dropped. */
export function getModels(slugs: string[]): ScoredModel[] {
  const seen = new Set<string>();
  return slugs.flatMap((s) => {
    if (seen.has(s)) return [];
    seen.add(s);
    const m = getModel(s);
    return m ? [m] : [];
  });
}

/** Rank of a model's Carma score within its segment, and the segment size. */
export function segmentRank(slug: string): { rank: number; of: number } | null {
  const model = getModel(slug);
  if (!model || model.carmaScore === null) return null;
  const peers = listModels().filter((m) => m.segment === model.segment);
  const r = ranks(peers.map((p) => p.carmaScore));
  const rank = r[peers.findIndex((p) => p.slug === slug)];
  return rank === null ? null : { rank, of: peers.length };
}

export function similarModels(slug: string): ScoredModel[] {
  const model = getModel(slug);
  if (!model) return [];
  return listModels().filter((m) => m.segment === model.segment && m.slug !== slug);
}

export function formatMad(price: number | null): string {
  return price === null ? "Prix à venir" : `${price.toLocaleString("fr-FR")} MAD`;
}

export function compareHref(slugs: string[]): string {
  return `/comparer?modeles=${slugs.map(encodeURIComponent).join(",")}`;
}
