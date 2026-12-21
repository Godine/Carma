import { eq } from "drizzle-orm";
import { models as sampleModels, outlets as sampleOutlets, reviews as sampleReviews } from "@/data/sample";
import { toHundred } from "@/lib/scores";
import type { Db } from "./client";
import { models, outlets, reviews } from "./schema";

/**
 * Replace the sample rows (is_sample = true) with the current contents of
 * src/data/sample.ts. Refuses to run once any real row exists: invented
 * reviews must never sit next to real ones.
 */
export async function seedSample(db: Db): Promise<void> {
  const real = await Promise.all([
    db.select({ x: outlets.id }).from(outlets).where(eq(outlets.isSample, false)).limit(1),
    db.select({ x: models.slug }).from(models).where(eq(models.isSample, false)).limit(1),
    db.select({ x: reviews.outletId }).from(reviews).where(eq(reviews.isSample, false)).limit(1),
  ]);
  if (real.some((r) => r.length > 0)) {
    throw new Error("The database holds real data; sample data cannot be added to it.");
  }

  const scaleOf = new Map(sampleOutlets.map((o) => [o.id, o.scaleMax]));
  for (const r of sampleReviews) {
    const max = scaleOf.get(r.outletId);
    if (max === undefined) throw new Error(`Review for unknown outlet ${r.outletId}`);
    toHundred(r.score, max); // throws when the score does not fit the scale
  }

  await db.transaction(async (tx) => {
    await tx.delete(reviews).where(eq(reviews.isSample, true));
    await tx.delete(models).where(eq(models.isSample, true));
    await tx.delete(outlets).where(eq(outlets.isSample, true));

    await tx.insert(outlets).values(sampleOutlets.map((o) => ({ ...o, isSample: true })));
    await tx.insert(models).values(sampleModels.map((m) => ({
      slug: m.slug, make: m.make, name: m.name, version: m.version, segment: m.segment,
      ...m.specs, pros: m.pros, cons: m.cons, isSample: true,
    })));
    await tx.insert(reviews).values(sampleReviews.map((r) => ({ ...r, isSample: true })));
  });
}
