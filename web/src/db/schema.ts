import { sql } from "drizzle-orm";
import {
  boolean, check, date, index, integer, jsonb, numeric, pgEnum, pgTable, primaryKey, serial, smallint, text, timestamp,
} from "drizzle-orm/pg-core";

export const segment = pgEnum("segment", ["citadine", "berline", "suv"]);
export const fuel = pgEnum("fuel", ["essence", "diesel", "hybride", "hybride_rechargeable", "electrique"]);

/** One run of the CSV import: who can trace a row back to the file it came from. */
export const imports = pgTable("imports", {
  id: serial("id").primaryKey(),
  ranAt: timestamp("ran_at", { withTimezone: true }).notNull().defaultNow(),
  /** File names with their SHA-256, and the counts of rows added and changed. */
  summary: jsonb("summary").notNull(),
});

/** A publication whose road tests feed the Carma score. */
export const outlets = pgTable("outlets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  /** Maximum of the outlet's own scale: 5, 10, 20 or 100. */
  scaleMax: smallint("scale_max").notNull(),
  scaleLabel: text("scale_label").notNull(),
  website: text("website"),
  /** True for invented placeholder outlets. Never shown publicly. */
  isSample: boolean("is_sample").notNull().default(false),
  importId: integer("import_id").references(() => imports.id),
}, (t) => [
  check("outlets_scale_max_positive", sql`${t.scaleMax} > 0`),
  check("outlets_real_have_website", sql`${t.isSample} OR ${t.website} IS NOT NULL`),
]);

/** One version of a new car as sold in Morocco. */
export const models = pgTable("models", {
  slug: text("slug").primaryKey(),
  make: text("make").notNull(),
  name: text("name").notNull(),
  version: text("version").notNull(),
  segment: segment("segment").notNull(),
  engine: text("engine").notNull(),
  powerHp: smallint("power_hp").notNull(),
  gearbox: text("gearbox").notNull(),
  bootLitres: smallint("boot_litres").notNull(),
  fuel: fuel("fuel").notNull().default("essence"),
  /** Electric range (WLTP) of a plug-in hybrid or electric car, in km. */
  electricRangeKm: smallint("electric_range_km"),
  euroNcapStars: smallint("euro_ncap_stars"),
  euroNcapYear: smallint("euro_ncap_year"),
  /** Catalogue price in MAD; null until checked against a Moroccan source. */
  priceMad: integer("price_mad"),
  priceCheckedOn: date("price_checked_on"),
  warranty: text("warranty"),
  /** Points cited by at least two reviews. */
  pros: text("pros").array().notNull().default(sql`'{}'::text[]`),
  cons: text("cons").array().notNull().default(sql`'{}'::text[]`),
  isSample: boolean("is_sample").notNull().default(false),
  importId: integer("import_id").references(() => imports.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("models_segment_idx").on(t.segment),
  check("models_price_has_date", sql`${t.priceMad} IS NULL OR ${t.priceCheckedOn} IS NOT NULL`),
  check("models_ncap_range", sql`${t.euroNcapStars} IS NULL OR ${t.euroNcapStars} BETWEEN 0 AND 5`),
  check("models_price_positive", sql`${t.priceMad} IS NULL OR ${t.priceMad} > 0`),
]);

/** One outlet's published verdict on one model: at most one per pair. */
export const reviews = pgTable("reviews", {
  outletId: text("outlet_id").notNull().references(() => outlets.id, { onDelete: "restrict" }),
  modelSlug: text("model_slug").notNull().references(() => models.slug, { onDelete: "cascade", onUpdate: "cascade" }),
  /** Score on the outlet's own scale, e.g. 4.5 for 4.5/5. */
  score: numeric("score", { precision: 5, scale: 2, mode: "number" }).notNull(),
  url: text("url"),
  publishedOn: date("published_on"),
  isSample: boolean("is_sample").notNull().default(false),
  importId: integer("import_id").references(() => imports.id),
}, (t) => [
  primaryKey({ columns: [t.outletId, t.modelSlug] }),
  index("reviews_model_idx").on(t.modelSlug),
  check("reviews_score_non_negative", sql`${t.score} >= 0`),
  /** A real review must point to the published test and say when it appeared. */
  check("reviews_real_have_source", sql`${t.isSample} OR (${t.url} IS NOT NULL AND ${t.publishedOn} IS NOT NULL)`),
]);

// ---------------------------------------------------------------------------
// Used cars, leads and social posts.

export const transmission = pgEnum("transmission", ["manuelle", "automatique"]);
export const sellerType = pgEnum("seller_type", ["particulier", "professionnel"]);
export const listingStatus = pgEnum("listing_status", ["pending", "published", "rejected", "sold"]);

/** A used car for sale. `family` groups listings for the valuation, e.g. "renault-clio". */
export const listings = pgTable("listings", {
  id: serial("id").primaryKey(),
  family: text("family").notNull(),
  make: text("make").notNull(),
  model: text("model").notNull(),
  version: text("version"),
  year: smallint("year").notNull(),
  mileageKm: integer("mileage_km").notNull(),
  fuel: fuel("fuel").notNull(),
  transmission: transmission("transmission").notNull(),
  city: text("city").notNull(),
  priceMad: integer("price_mad").notNull(),
  sellerType: sellerType("seller_type").notNull(),
  /** Contact details of people who listed through Carma. Never shown on the site. */
  sellerName: text("seller_name"),
  sellerPhone: text("seller_phone"),
  sellerEmail: text("seller_email"),
  description: text("description"),
  status: listingStatus("status").notNull().default("pending"),
  postedAt: timestamp("posted_at", { withTimezone: true }).notNull().defaultNow(),
  isSample: boolean("is_sample").notNull().default(false),
}, (t) => [
  index("listings_family_idx").on(t.family, t.status),
  index("listings_posted_idx").on(t.postedAt),
  check("listings_year_range", sql`${t.year} BETWEEN 1980 AND 2100`),
  check("listings_mileage_non_negative", sql`${t.mileageKm} >= 0`),
  check("listings_price_positive", sql`${t.priceMad} > 0`),
]);

export const leadKind = pgEnum("lead_kind", ["offre_neuf", "contact_annonce"]);
export const leadStatus = pgEnum("lead_status", ["nouveau", "contacte", "clos"]);

/** A buyer asking for a dealer offer on a new car, or contacting a seller. */
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  kind: leadKind("kind").notNull(),
  modelSlug: text("model_slug").references(() => models.slug, { onDelete: "set null", onUpdate: "cascade" }),
  listingId: integer("listing_id").references(() => listings.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  city: text("city"),
  message: text("message"),
  /** When the person ticked the consent box. A lead without consent is never stored. */
  consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
  status: leadStatus("status").notNull().default("nouveau"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  isSample: boolean("is_sample").notNull().default(false),
}, (t) => [index("leads_created_idx").on(t.createdAt)]);

export const socialPlatform = pgEnum("social_platform", ["instagram", "facebook", "tiktok"]);
export const postStatus = pgEnum("post_status", ["brouillon", "approuve", "rejete", "publie"]);

/** A social media post drafted from Carma's data. Nothing is published without approval. */
export const socialPosts = pgTable("social_posts", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  platform: socialPlatform("platform").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  hashtags: text("hashtags").array().notNull().default(sql`'{}'::text[]`),
  /** Link the post points to, on the site. */
  link: text("link"),
  /** "modele" (fixed wording) or the AI model that wrote it. */
  generator: text("generator").notNull(),
  status: postStatus("status").notNull().default("brouillon"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  isSample: boolean("is_sample").notNull().default(false),
}, (t) => [index("social_posts_status_idx").on(t.status, t.createdAt)]);
