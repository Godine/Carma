import { createDb } from "./client";

async function main() {
  const { migrate, close } = await createDb();
  try {
    await migrate();
    console.log("Migrations applied.");
  } finally {
    await close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
