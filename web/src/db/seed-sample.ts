import { eq } from "drizzle-orm";
import { models as sampleModels, outlets as sampleOutlets, reviews as sampleReviews } from "@/data/sample";
import { toHundred } from "@/lib/scores";
import type { Db } from "./client";
import { models, outlets, reviews } from "./schema";

/**
 * Replace the sample rows (is_sample = true) with the current contents of
 * src/data/sample.ts. Real rows are never touched; a sample slug that clashes
 * with a real row makes the whole transaction fail.
 */
export async function seedSample(db: Db): Promise<void> {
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
