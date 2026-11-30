import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import pg from "pg";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export type DbHandle = {
  db: Db;
  migrate(): Promise<void>;
  close(): Promise<void>;
};

// `apps/api/drizzle`, reached from src/db/ (tsx, tests) or from dist/ (bundled build).
function migrationsFolder(): string {
  for (const rel of ["../../drizzle", "../drizzle"]) {
    const dir = fileURLToPath(new URL(rel, import.meta.url));
    if (existsSync(`${dir}/meta/_journal.json`)) return dir;
  }
  throw new Error("Drizzle migrations folder not found");
}

/**
 * `pg` Pool when a URL is given (Neon in production), PGlite otherwise.
 * PGlite is in memory unless `pgliteDir` (default: the PGLITE_DIR env var,
 * e.g. `.data/pglite`) points to a directory; pass `null` to force memory.
 */
export async function createDb(
  databaseUrl?: string,
  opts: { pgliteDir?: string | null } = {},
): Promise<DbHandle> {
  const casing = "snake_case" as const;

  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl });
    // Neon drops idle connections on autosuspend; without a listener the
    // idle-client 'error' event would crash the process.
    pool.on("error", (err) => console.error("pg pool idle client error", err));
    const db = drizzlePg({ client: pool, schema, casing });
    return {
      db,
      migrate: () => migratePg(db, { migrationsFolder: migrationsFolder() }),
      close: () => pool.end(),
    };
  }

  const dataDir =
    opts.pgliteDir === undefined
      ? process.env.PGLITE_DIR
      : (opts.pgliteDir ?? undefined);
  const client = new PGlite(dataDir);
  const db = drizzlePglite({ client, schema, casing });
  return {
    db,
    migrate: () => migratePglite(db, { migrationsFolder: migrationsFolder() }),
    close: () => client.close(),
  };
}
