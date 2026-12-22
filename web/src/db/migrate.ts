import { createDb } from "./client";
import { syncSampleCatalog } from "./seed-sample";

/**
 * Applies drizzle/*.sql. On Vercel it runs inside the build:
 * - production deployments always migrate;
 * - preview deployments migrate only when MIGRATE_PREVIEWS=1, which should be
 *   set only once each preview gets its own Neon branch. Otherwise a preview of
 *   an unmerged branch would change the production database.
 * Migrations go through the direct (unpooled) address when there is one:
 * the pooler does not support the locks they take.
 * Then a sample database gets any new sample models (see syncSampleCatalog).
 */
async function main() {
  const env = process.env.VERCEL_ENV;
  if (env && env !== "production" && process.env.MIGRATE_PREVIEWS !== "1") {
    console.log(`Skipping migrations on a ${env} deployment (set MIGRATE_PREVIEWS=1 once previews have their own database branch).`);
    return;
  }
  const { db, migrate, close } = await createDb(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL);
  try {
    await migrate();
    console.log("Migrations applied.");
    console.log(await syncSampleCatalog(db));
  } finally {
    await close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
