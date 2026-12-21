import { createHash } from "node:crypto";
import { eq, inArray, sql, TransactionRollbackError } from "drizzle-orm";
import type { Db } from "@/db/client";
import * as t from "@/db/schema";
import { isSampleData } from "@/lib/catalog";
import { readCsv, type CsvRow } from "./csv";
import {
  MODEL_COLUMNS, OUTLET_COLUMNS, REVIEW_COLUMNS, RowErrors,
  validateModels, validateOutlets, validateReviews,
} from "./validate";

export type ImportFiles = Partial<Record<"outlets" | "models" | "reviews", { name: string; bytes: Uint8Array }>>;

export interface TableReport {
  added: string[];
  /** Key, then each changed field with its old and new value. */
  changed: { key: string; fields: Record<string, [unknown, unknown]> }[];
  unchanged: number;
}

export type ImportResult =
  | { ok: true; dryRun: boolean; importId: number | null; outlets: TableReport; models: TableReport; reviews: TableReport }
  | { ok: false; errors: string[] };

const empty = (): TableReport => ({ added: [], changed: [], unchanged: 0 });

/** Compare the imported fields of a new row with the stored one. */
function diff<T extends object>(next: T, stored: Record<string, unknown> | undefined): Record<string, [unknown, unknown]> | null {
  if (!stored) return null;
  const out: Record<string, [unknown, unknown]> = {};
  for (const [k, v] of Object.entries(next)) {
    if (JSON.stringify(stored[k] ?? null) !== JSON.stringify(v ?? null)) out[k] = [stored[k] ?? null, v];
  }
  return out;
}

function classify<T extends object>(rows: T[], key: (r: T) => string, stored: Map<string, Record<string, unknown>>) {
  const report = empty();
  const write: T[] = [];
  for (const r of rows) {
    const k = key(r);
    const d = diff(r, stored.get(k));
    if (d === null) { report.added.push(k); write.push(r); }
    else if (Object.keys(d).length) { report.changed.push({ key: k, fields: d }); write.push(r); }
    else report.unchanged++;
  }
  return { report, write };
}

/**
 * Import outlets, models and reviews from CSV files. All or nothing: any
 * error, in the files or from the database, leaves the database as it was.
 * Rows are added or updated, never deleted.
 */
export async function importCsv(db: Db, files: ImportFiles, opts: { dryRun: boolean }): Promise<ImportResult> {
  if (!files.outlets && !files.models && !files.reviews) return { ok: false, errors: ["No file to import."] };
  if (await isSampleData(db)) {
    return { ok: false, errors: ["The database holds sample data. Real and invented reviews must never mix: run `npm run db:clear-sample` first."] };
  }

  const errors: string[] = [];
  const read = (kind: keyof ImportFiles, columns: { required: string[]; optional: string[] }): CsvRow[] => {
    const f = files[kind];
    if (!f) return [];
    try { return readCsv(f.bytes, columns); } catch (e) { errors.push(`${f.name}: ${(e as Error).message}`); return []; }
  };
  const outletRows = read("outlets", OUTLET_COLUMNS);
  const modelRows = read("models", MODEL_COLUMNS);
  const reviewRows = read("reviews", REVIEW_COLUMNS);

  const rowErrors = (kind: keyof ImportFiles) => new RowErrors(files[kind]?.name ?? kind);
  const oErr = rowErrors("outlets"), mErr = rowErrors("models"), rErr = rowErrors("reviews");
  const outlets = validateOutlets(outletRows, oErr);
  const models = validateModels(modelRows, mErr);

  const [dbOutlets, dbModels] = await Promise.all([
    db.select({ id: t.outlets.id, scaleMax: t.outlets.scaleMax }).from(t.outlets),
    db.select({ slug: t.models.slug }).from(t.models),
  ]);
  const scaleOf = new Map(dbOutlets.map((o) => [o.id, o.scaleMax]));
  for (const o of outlets) scaleOf.set(o.id, o.scaleMax);
  const knownModels = new Set([...dbModels.map((m) => m.slug), ...models.map((m) => m.slug)]);
  const reviews = validateReviews(reviewRows, rErr, scaleOf, knownModels);

  errors.push(...oErr.list, ...mErr.list, ...rErr.list);
  if (errors.length) return { ok: false, errors };

  const summaryFiles = Object.values(files).map((f) => ({ name: f.name, sha256: createHash("sha256").update(f.bytes).digest("hex") }));
  let result: ImportResult | undefined;

  try {
    await db.transaction(async (tx) => {
      const [run] = await tx.insert(t.imports).values({ summary: { files: summaryFiles } }).returning({ id: t.imports.id });

      const storedOutlets = outlets.length
        ? await tx.select().from(t.outlets).where(inArray(t.outlets.id, outlets.map((o) => o.id))) : [];
      const o = classify(outlets, (r) => r.id, new Map(storedOutlets.map((r) => [r.id, r])));
      for (const r of o.write) {
        await tx.insert(t.outlets).values({ ...r, importId: run.id })
          .onConflictDoUpdate({ target: t.outlets.id, set: { ...r, importId: run.id } });
      }

      const storedModels = models.length
        ? await tx.select().from(t.models).where(inArray(t.models.slug, models.map((m) => m.slug))) : [];
      const m = classify(models, (r) => r.slug, new Map(storedModels.map((r) => [r.slug, r])));
      for (const r of m.write) {
        await tx.insert(t.models).values({ ...r, importId: run.id })
          .onConflictDoUpdate({ target: t.models.slug, set: { ...r, importId: run.id, updatedAt: sql`now()` } });
      }

      const storedReviews = reviews.length
        ? await tx.select().from(t.reviews).where(inArray(t.reviews.modelSlug, [...new Set(reviews.map((r) => r.modelSlug))])) : [];
      const rv = classify(reviews, (r) => `${r.outletId}/${r.modelSlug}`,
        new Map(storedReviews.map((r) => [`${r.outletId}/${r.modelSlug}`, r])));
      for (const r of rv.write) {
        await tx.insert(t.reviews).values({ ...r, importId: run.id })
          .onConflictDoUpdate({ target: [t.reviews.outletId, t.reviews.modelSlug], set: { ...r, importId: run.id } });
      }

      const counts = (x: TableReport) => ({ added: x.added.length, changed: x.changed.length, unchanged: x.unchanged });
      await tx.update(t.imports)
        .set({ summary: { files: summaryFiles, outlets: counts(o.report), models: counts(m.report), reviews: counts(rv.report) } })
        .where(eq(t.imports.id, run.id));

      result = { ok: true, dryRun: opts.dryRun, importId: opts.dryRun ? null : run.id,
        outlets: o.report, models: m.report, reviews: rv.report };
      if (opts.dryRun) tx.rollback();
    });
  } catch (e) {
    if (!(e instanceof TransactionRollbackError)) {
      const cause = (e as Error & { cause?: Error }).cause;
      return { ok: false, errors: [`The database refused the import: ${cause?.message ?? (e as Error).message}`] };
    }
  }
  return result!;
}
