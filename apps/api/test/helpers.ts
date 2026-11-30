import type { Hono } from "hono";
import { createApp } from "../src/app";
import { seed } from "../src/db/seed";
import { createDb, type Db } from "../src/db/client";

export async function makeTestApp(
  opts: { seed?: boolean; now?: () => Date; corsOrigins?: string[] } = {},
): Promise<{ app: Hono; db: Db; close(): Promise<void> }> {
  const { db, migrate, close } = await createDb(undefined, { pgliteDir: null });
  await migrate();
  if (opts.seed ?? true) await seed(db);
  const app = createApp({
    db,
    corsOrigins: opts.corsOrigins ?? [],
    now: opts.now,
  });
  return { app, db, close };
}
