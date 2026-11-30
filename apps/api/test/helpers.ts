import type { Hono } from "hono";
import { createApp } from "../src/app";
import { createDb, type Db } from "../src/db/client";

export async function makeTestApp(
  opts: { seed?: boolean; now?: () => Date } = {},
): Promise<{ app: Hono; db: Db; close(): Promise<void> }> {
  // `seed` defaults to false until the seed lands (Task 4 flips it to true).
  if (opts.seed) throw new Error("Seeding is not implemented yet");
  const { db, migrate, close } = await createDb(undefined, { pgliteDir: null });
  await migrate();
  const app = createApp({ db, corsOrigins: [], now: opts.now });
  return { app, db, close };
}
