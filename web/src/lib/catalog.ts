/**
 * The only module pages read data through. Rows come from PostgreSQL; scores
 * are computed here from the stored originals, so a change of formula never
 * needs a data migration.
 */
import { asc, eq, inArray, or } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import * as t from "@/db/schema";
import { carmaScore, formatOriginal, ranks, toHundred } from "./scores";
import type { CarModel, Outlet, Review } from "./types";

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

type ModelRow = typeof t.models.$inferSelect;
type OutletRow = typeof t.outlets.$inferSelect;

const toOutlet = (o: OutletRow): Outlet =>
  ({ id: o.id, name: o.name, country: o.country, scaleMax: o.scaleMax, scaleLabel: o.scaleLabel });

const toModel = (m: ModelRow): CarModel => ({
  slug: m.slug, make: m.make, name: m.name, version: m.version, segment: m.segment,
  specs: {
    engine: m.engine, powerHp: m.powerHp, gearbox: m.gearbox, bootLitres: m.bootLitres,
    euroNcapStars: m.euroNcapStars, euroNcapYear: m.euroNcapYear, priceMad: m.priceMad, warranty: m.warranty,
  },
  pros: m.pros, cons: m.cons,
});

/** Load models and score them: one query for reviews, one for outlets. */
async function scoreRows(db: Db, rows: ModelRow[]): Promise<ScoredModel[]> {
  if (rows.length === 0) return [];
  const slugs = rows.map((m) => m.slug);
  const [reviewRows, outletRows] = await Promise.all([
    db.select().from(t.reviews).where(inArray(t.reviews.modelSlug, slugs)),
    db.select().from(t.outlets).orderBy(asc(t.outlets.name)),
  ]);
  const outletById = new Map(outletRows.map((o) => [o.id, toOutlet(o)]));
  const outletOrder = new Map(outletRows.map((o, i) => [o.id, i]));

  return rows.map((m) => {
    const own: Review[] = reviewRows
      .filter((r) => r.modelSlug === m.slug)
      .sort((a, b) => (outletOrder.get(a.outletId) ?? 0) - (outletOrder.get(b.outletId) ?? 0))
      .map((r) => ({ outletId: r.outletId, modelSlug: r.modelSlug, score: r.score, url: r.url, publishedOn: r.publishedOn }));
    return {
      ...toModel(m),
      carmaScore: carmaScore(own, outletById),
      reviews: own.flatMap((r) => {
        const outlet = outletById.get(r.outletId);
        return outlet
          ? [{ outlet, outOf100: toHundred(r.score, outlet.scaleMax),
               original: formatOriginal(r.score, outlet.scaleMax), url: r.url }]
          : [];
      }),
    };
  });
}

/** True when any row shown on the site is invented sample data. */
export async function isSampleData(db?: Db): Promise<boolean> {
  db ??= await getDb();
  const [o, m, r] = await Promise.all([
    db.select({ x: t.outlets.id }).from(t.outlets).where(eq(t.outlets.isSample, true)).limit(1),
    db.select({ x: t.models.slug }).from(t.models).where(eq(t.models.isSample, true)).limit(1),
    db.select({ x: t.reviews.outletId }).from(t.reviews).where(eq(t.reviews.isSample, true)).limit(1),
  ]);
  return o.length + m.length + r.length > 0;
}

export async function listOutlets(db?: Db): Promise<Outlet[]> {
  db ??= await getDb();
  return (await db.select().from(t.outlets).orderBy(asc(t.outlets.name))).map(toOutlet);
}

export async function listModels(db?: Db): Promise<ScoredModel[]> {
  db ??= await getDb();
  const rows = await db.select().from(t.models).orderBy(asc(t.models.make), asc(t.models.name));
  return scoreRows(db, rows);
}

export async function getModel(slug: string, db?: Db): Promise<ScoredModel | null> {
  return (await getModels([slug], db))[0] ?? null;
}

/** Models in the order asked; unknown and repeated slugs are dropped. */
export async function getModels(slugs: string[], db?: Db): Promise<ScoredModel[]> {
  const wanted = [...new Set(slugs)];
  if (wanted.length === 0) return [];
  db ??= await getDb();
  const rows = await db.select().from(t.models).where(inArray(t.models.slug, wanted));
  const scored = new Map((await scoreRows(db, rows)).map((m) => [m.slug, m]));
  return wanted.flatMap((s) => scored.get(s) ?? []);
}

/** A model and the rest of its segment, scored together. */
async function withPeers(slug: string, db?: Db): Promise<{ model: ScoredModel; peers: ScoredModel[] } | null> {
  db ??= await getDb();
  const self = db.select({ s: t.models.segment }).from(t.models).where(eq(t.models.slug, slug));
  const rows = await db.select().from(t.models)
    .where(or(eq(t.models.slug, slug), inArray(t.models.segment, self)))
    .orderBy(asc(t.models.make), asc(t.models.name));
  const peers = await scoreRows(db, rows);
  const model = peers.find((p) => p.slug === slug);
  return model ? { model, peers } : null;
}

/** Rank of a model's Carma score within its segment, and the segment size. */
export async function segmentRank(slug: string, db?: Db): Promise<{ rank: number; of: number } | null> {
  const found = await withPeers(slug, db);
  if (!found || found.model.carmaScore === null) return null;
  const r = ranks(found.peers.map((p) => p.carmaScore));
  const rank = r[found.peers.findIndex((p) => p.slug === slug)];
  return rank === null ? null : { rank, of: found.peers.length };
}

export async function similarModels(slug: string, db?: Db): Promise<ScoredModel[]> {
  const found = await withPeers(slug, db);
  return found ? found.peers.filter((p) => p.slug !== slug) : [];
}

export function formatMad(price: number | null): string {
  return price === null ? "Prix à venir" : `${price.toLocaleString("fr-FR")} MAD`;
}

export function compareHref(slugs: string[]): string {
  return `/comparer?modeles=${slugs.map(encodeURIComponent).join(",")}`;
}
