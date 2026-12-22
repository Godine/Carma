/**
 * Used cars, leads and moderation. Like catalog.ts, the only module pages use
 * for this data. Valuations are computed per request from published listings;
 * that is fine for thousands of listings, and should move to a nightly table
 * well before hundreds of thousands.
 */
import { and, asc, count, desc, eq, gte, inArray, lte, sql, type SQL } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import * as t from "@/db/schema";
import type { FUELS } from "./forms";
import {
  dealRating, fitModel, marketIndex, medianByYear, predict,
  type DealRating, type Estimate, type Fit, type MarketPoint,
} from "./valuation";

export type Listing = typeof t.listings.$inferSelect;
/** What the public pages may show: never the seller's contact details. */
export type PublicListing = Omit<Listing, "sellerName" | "sellerPhone" | "sellerEmail">;

export interface RatedListing extends PublicListing {
  estimate: Estimate | null;
  deal: { rating: DealRating; gapPct: number } | null;
}

const publicColumns = {
  id: t.listings.id, family: t.listings.family, make: t.listings.make, model: t.listings.model,
  version: t.listings.version, year: t.listings.year, mileageKm: t.listings.mileageKm, fuel: t.listings.fuel,
  transmission: t.listings.transmission, city: t.listings.city, priceMad: t.listings.priceMad,
  sellerType: t.listings.sellerType, description: t.listings.description, status: t.listings.status,
  postedAt: t.listings.postedAt, isSample: t.listings.isSample,
};

const refYear = () => new Date().getUTCFullYear();

/** One fit per model family, from its published listings. */
export async function loadFits(db: Db, families?: string[]): Promise<Map<string, { fit: Fit; points: MarketPoint[] }>> {
  // No families asked for: nothing to fit (and an empty IN list is not valid SQL).
  if (families && families.length === 0) return new Map();
  const where = families
    ? and(eq(t.listings.status, "published"), inArray(t.listings.family, families))
    : eq(t.listings.status, "published");
  const rows = await db.select({
    family: t.listings.family, year: t.listings.year, mileageKm: t.listings.mileageKm,
    transmission: t.listings.transmission, priceMad: t.listings.priceMad, postedAt: t.listings.postedAt,
  }).from(t.listings).where(where);
  const grouped = new Map<string, MarketPoint[]>();
  for (const r of rows) (grouped.get(r.family) ?? grouped.set(r.family, []).get(r.family)!).push(r);
  const out = new Map<string, { fit: Fit; points: MarketPoint[] }>();
  for (const [family, points] of grouped) {
    const fit = fitModel(points, refYear());
    if (fit) out.set(family, { fit, points });
  }
  return out;
}

function rate(l: PublicListing, fits: Map<string, { fit: Fit }>): RatedListing {
  const f = fits.get(l.family);
  const estimate = f ? predict(f.fit, l) : null;
  return { ...l, estimate, deal: estimate ? dealRating(l.priceMad, estimate.estimate) : null };
}

export interface SearchFilters {
  /** Brand, as written in listings ("Dacia"). */
  make?: string;
  family?: string;
  priceMax?: number;
  yearMin?: number;
  kmMax?: number;
  city?: string;
  transmission?: "manuelle" | "automatique";
  fuel?: (typeof FUELS)[number];
  dealsOnly?: boolean;
  sort?: "recent" | "prix-asc" | "prix-desc" | "affaire";
  page?: number;
}

export const PAGE_SIZE = 24;

export async function searchListings(f: SearchFilters, db?: Db): Promise<{ items: RatedListing[]; total: number; page: number; pages: number }> {
  db ??= await getDb();
  const where: SQL[] = [eq(t.listings.status, "published")];
  if (f.family) where.push(eq(t.listings.family, f.family));
  if (f.make) where.push(eq(t.listings.make, f.make));
  if (f.priceMax) where.push(lte(t.listings.priceMad, f.priceMax));
  if (f.yearMin) where.push(gte(t.listings.year, f.yearMin));
  if (f.kmMax) where.push(lte(t.listings.mileageKm, f.kmMax));
  if (f.city) where.push(eq(t.listings.city, f.city));
  if (f.transmission) where.push(eq(t.listings.transmission, f.transmission));
  if (f.fuel) where.push(eq(t.listings.fuel, f.fuel));

  const page = Math.max(1, f.page ?? 1);
  const rated = async (rows: PublicListing[]) => {
    const fits = await loadFits(db, [...new Set(rows.map((r) => r.family))]);
    return rows.map((r) => rate(r, fits));
  };

  // Rating depends on the valuation, so "deals only" and "best deal first" are
  // filtered and sorted after rating, over every matching listing.
  if (f.dealsOnly || f.sort === "affaire") {
    let items = await rated(await db.select(publicColumns).from(t.listings).where(and(...where)));
    if (f.dealsOnly) items = items.filter((i) => i.deal?.rating === "bonne-affaire");
    items.sort((a, b) => (a.deal?.gapPct ?? 999) - (b.deal?.gapPct ?? 999));
    const total = items.length;
    return { items: items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
  }

  const order = f.sort === "prix-asc" ? [asc(t.listings.priceMad)]
    : f.sort === "prix-desc" ? [desc(t.listings.priceMad)]
    : [desc(t.listings.postedAt)];
  const [{ n }] = await db.select({ n: count() }).from(t.listings).where(and(...where));
  const rows = await db.select(publicColumns).from(t.listings).where(and(...where))
    .orderBy(...order, asc(t.listings.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  return { items: await rated(rows), total: n, page, pages: Math.max(1, Math.ceil(n / PAGE_SIZE)) };
}

export async function getListing(id: number, db?: Db): Promise<{ listing: RatedListing; similar: RatedListing[] } | null> {
  if (!Number.isInteger(id) || id < 1) return null;
  db ??= await getDb();
  const [row] = await db.select(publicColumns).from(t.listings)
    .where(and(eq(t.listings.id, id), eq(t.listings.status, "published")));
  if (!row) return null;
  const fits = await loadFits(db, [row.family]);
  const similarRows = await db.select(publicColumns).from(t.listings)
    .where(and(eq(t.listings.family, row.family), eq(t.listings.status, "published"), sql`${t.listings.id} <> ${id}`))
    .orderBy(sql`abs(${t.listings.year} - ${row.year})`, sql`abs(${t.listings.mileageKm} - ${row.mileageKm})`)
    .limit(4);
  return { listing: rate(row, fits), similar: similarRows.map((r) => rate(r, fits)) };
}

export interface Family { family: string; make: string; model: string; listings: number }

/** Models that have published listings, for the search and valuation menus. */
export async function listFamilies(db?: Db): Promise<Family[]> {
  db ??= await getDb();
  return db.select({ family: t.listings.family, make: t.listings.make, model: t.listings.model, listings: count() })
    .from(t.listings).where(eq(t.listings.status, "published"))
    .groupBy(t.listings.family, t.listings.make, t.listings.model)
    .orderBy(asc(t.listings.make), asc(t.listings.model));
}

/** Published listings per city, most first. */
export async function listCityCounts(db?: Db): Promise<{ city: string; listings: number }[]> {
  db ??= await getDb();
  return db.select({ city: t.listings.city, listings: count() }).from(t.listings)
    .where(eq(t.listings.status, "published")).groupBy(t.listings.city).orderBy(desc(count()), asc(t.listings.city));
}

export async function listCities(db?: Db): Promise<string[]> {
  db ??= await getDb();
  const rows = await db.selectDistinct({ city: t.listings.city }).from(t.listings)
    .where(eq(t.listings.status, "published")).orderBy(asc(t.listings.city));
  return rows.map((r) => r.city);
}

export interface Valuation {
  family: Family;
  estimate: Estimate | null;
  byYear: { year: number; median: number; count: number }[];
}

export async function valuate(
  family: string, car: { year: number; mileageKm: number; transmission: "manuelle" | "automatique" }, db?: Db,
): Promise<Valuation | null> {
  db ??= await getDb();
  const fam = (await listFamilies(db)).find((f) => f.family === family);
  if (!fam) return null;
  const fits = await loadFits(db, [family]);
  const f = fits.get(family);
  const points = f?.points ?? [];
  return { family: fam, estimate: f ? predict(f.fit, car) : null, byYear: medianByYear(points) };
}

/** The market index across all models, by month. */
export async function marketTrend(db?: Db) {
  db ??= await getDb();
  return marketIndex([...(await loadFits(db)).values()]);
}

// ---------------------------------------------------------------------------
// Writes from the public site.

export interface NewListing {
  family: string; make: string; model: string; version: string | null;
  year: number; mileageKm: number; fuel: Listing["fuel"]; transmission: Listing["transmission"];
  city: string; priceMad: number; description: string | null;
  sellerName: string; sellerPhone: string; sellerEmail: string | null;
}

/** A listing from "Vendre ma voiture". It waits for moderation before it shows. */
export async function createListing(input: NewListing, db?: Db): Promise<number> {
  db ??= await getDb();
  const [row] = await db.insert(t.listings)
    .values({ ...input, sellerType: "particulier", status: "pending" })
    .returning({ id: t.listings.id });
  return row.id;
}

export interface NewLead {
  kind: "offre_neuf" | "contact_annonce";
  modelSlug: string | null; listingId: number | null;
  name: string; phone: string; email: string | null; city: string | null; message: string | null;
}

export async function createLead(input: NewLead, db?: Db): Promise<number> {
  db ??= await getDb();
  const [row] = await db.insert(t.leads).values({ ...input, consentAt: new Date() }).returning({ id: t.leads.id });
  return row.id;
}

// ---------------------------------------------------------------------------
// Dealer and admin views. Only behind the password (see middleware.ts).

export async function listLeads(status?: Lead["status"], db?: Db) {
  db ??= await getDb();
  return db.select({
    lead: t.leads,
    model: { make: t.models.make, name: t.models.name },
    listing: { id: t.listings.id, make: t.listings.make, model: t.listings.model, year: t.listings.year, priceMad: t.listings.priceMad },
  }).from(t.leads)
    .leftJoin(t.models, eq(t.leads.modelSlug, t.models.slug))
    .leftJoin(t.listings, eq(t.leads.listingId, t.listings.id))
    .where(status ? eq(t.leads.status, status) : undefined)
    .orderBy(desc(t.leads.createdAt));
}
export type Lead = typeof t.leads.$inferSelect;

export async function setLeadStatus(id: number, status: Lead["status"], db?: Db) {
  db ??= await getDb();
  await db.update(t.leads).set({ status }).where(eq(t.leads.id, id));
}

export async function pendingListings(db?: Db): Promise<Listing[]> {
  db ??= await getDb();
  return db.select().from(t.listings).where(eq(t.listings.status, "pending")).orderBy(desc(t.listings.postedAt));
}

export async function moderateListing(id: number, decision: "published" | "rejected", db?: Db) {
  db ??= await getDb();
  await db.update(t.listings).set({ status: decision })
    .where(and(eq(t.listings.id, id), eq(t.listings.status, "pending")));
}

export async function dashboardCounts(db?: Db) {
  db ??= await getDb();
  const [[l], [p], [n], [d]] = await Promise.all([
    db.select({ n: count() }).from(t.listings).where(eq(t.listings.status, "published")),
    db.select({ n: count() }).from(t.listings).where(eq(t.listings.status, "pending")),
    db.select({ n: count() }).from(t.leads).where(eq(t.leads.status, "nouveau")),
    db.select({ n: count() }).from(t.socialPosts).where(eq(t.socialPosts.status, "brouillon")),
  ]);
  return { published: l.n, pending: p.n, newLeads: n.n, draftPosts: d.n };
}
