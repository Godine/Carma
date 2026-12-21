import { createDb } from "./client";
import { seedSample } from "./seed-sample";

async function main() {
  const { db, close } = await createDb();
  try {
    await seedSample(db);
    console.log("Sample data loaded (marked is_sample = true).");
  } finally {
    await close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
