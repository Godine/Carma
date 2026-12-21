import { readFile } from "node:fs/promises";
import path from "node:path";
import { createDb } from "@/db/client";
import { importCsv, type ImportFiles, type TableReport } from "./run";

const USAGE = `Usage: npm run db:import -- <folder> [--apply]

Reads outlets.csv, models.csv and reviews.csv from <folder> (any of them may be
missing). Without --apply nothing is written: the import runs and is rolled back.`;

async function load(dir: string): Promise<ImportFiles> {
  const files: ImportFiles = {};
  for (const kind of ["outlets", "models", "reviews"] as const) {
    const file = path.join(dir, `${kind}.csv`);
    try {
      files[kind] = { name: `${kind}.csv`, bytes: await readFile(file) };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  }
  return files;
}

function print(name: string, r: TableReport) {
  console.log(`${name}: ${r.added.length} added, ${r.changed.length} changed, ${r.unchanged} unchanged`);
  for (const k of r.added) console.log(`  + ${k}`);
  for (const c of r.changed) {
    const fields = Object.entries(c.fields).map(([f, [a, b]]) => `${f} ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
    console.log(`  ~ ${c.key}: ${fields.join("; ")}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const dirs = args.filter((a) => !a.startsWith("--"));
  if (dirs.length !== 1 || args.some((a) => a.startsWith("--") && a !== "--apply")) {
    console.error(USAGE);
    process.exit(2);
  }

  const { db, close } = await createDb();
  try {
    const result = await importCsv(db, await load(dirs[0]), { dryRun: !apply });
    if (!result.ok) {
      console.error(`Nothing was imported. ${result.errors.length} problem(s):`);
      for (const e of result.errors) console.error(`  ${e}`);
      process.exitCode = 1;
      return;
    }
    print("Outlets", result.outlets);
    print("Models", result.models);
    print("Reviews", result.reviews);
    console.log(result.dryRun
      ? "\nDry run: nothing was written. Run again with --apply to import."
      : `\nImported as import #${result.importId}.`);
  } finally {
    await close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
