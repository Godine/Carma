import { eq } from "drizzle-orm";
import { createDb } from "./client";
import { models, outlets, reviews } from "./schema";

/** Delete every sample row (is_sample = true). Real rows are not touched. */
async function main() {
  const { db, close } = await createDb();
  try {
    await db.transaction(async (tx) => {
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
