import { sql } from "drizzle-orm";
import {
  boolean, check, date, index, integer, jsonb, numeric, pgEnum, pgTable, primaryKey, serial, smallint, text, timestamp,
} from "drizzle-orm/pg-core";

export const segment = pgEnum("segment", ["citadine", "berline", "suv"]);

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
