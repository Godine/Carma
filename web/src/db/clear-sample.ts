import { eq } from "drizzle-orm";
import { createDb } from "./client";
import { leads, listings, models, outlets, reviews, socialPosts } from "./schema";

/** Delete every sample row (is_sample = true). Real rows are not touched. */
async function main() {
  const { db, close } = await createDb();
  try {
    await db.transaction(async (tx) => {
      await tx.delete(socialPosts).where(eq(socialPosts.isSample, true));
      await tx.delete(leads).where(eq(leads.isSample, true));
      await tx.delete(listings).where(eq(listings.isSample, true));
      await tx.delete(reviews).where(eq(reviews.isSample, true));
      await tx.delete(models).where(eq(models.isSample, true));
      await tx.delete(outlets).where(eq(outlets.isSample, true));
    });
    console.log("Sample data removed.");
  } finally {
    await close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
