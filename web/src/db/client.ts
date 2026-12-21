import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import path from "node:path";
import * as schema from "./schema";

/**
 * One database handle for the whole app.
 *
 * - DATABASE_URL set: a real PostgreSQL server (production, staging).
 * - DATABASE_URL unset: PGlite, PostgreSQL compiled to WebAssembly, stored in
 *   ./.pglite. Same SQL, no server to install; for local work only.
 * - "memory://" gives a throwaway in-memory PGlite, used by the tests.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

export async function createDb(url = process.env.DATABASE_URL): Promise<{ db: Db; close: () => Promise<void>; migrate: () => Promise<void> }> {
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const sql = postgres(url, {
      // On Vercel every function instance opens its own pool: keep it to one
      // connection and let Neon's pooler share them.
      max: process.env.VERCEL ? 1 : 5,
      // Neon's pooled address (host contains "-pooler") runs PgBouncer in
      // transaction mode, which cannot keep prepared statements.
      prepare: !/-pooler\./.test(url),
      onnotice: () => {},
    });
    const db = drizzlePostgres(sql, { schema });
    return { db, close: () => sql.end(), migrate: () => migratePostgres(db, { migrationsFolder: MIGRATIONS }) };
  }
  if (process.env.NODE_ENV === "production" && url !== "memory://") {
    throw new Error("DATABASE_URL must point to a PostgreSQL server in production.");
  }
  const client = new PGlite(url === "memory://" ? undefined : path.join(process.cwd(), ".pglite"));
  const db = drizzlePglite(client, { schema });
  return { db, close: () => client.close(), migrate: () => migratePglite(db, { migrationsFolder: MIGRATIONS }) };
}

// Reuse one connection across hot reloads in development.
const globalForDb = globalThis as unknown as { carmaDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.carmaDb ??= createDb().then((h) => h.db);
  return globalForDb.carmaDb;
}
