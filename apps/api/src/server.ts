import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { createDb } from "./db/client";
import { seed } from "./db/seed";
import { loadEnv } from "./env";
import { cleanupOldOrders } from "./services/cleanup";

const HOUR_MS = 3_600_000;

const env = loadEnv();
const { db, migrate, close } = await createDb(env.DATABASE_URL);
await migrate();
await seed(db);

async function cleanup() {
  try {
    const deleted = await cleanupOldOrders(db, new Date());
    console.log(`Cleanup removed ${deleted} old orders`);
  } catch (err) {
    console.error("Cleanup failed", err);
  }
}
await cleanup();
const timer = setInterval(cleanup, HOUR_MS);
timer.unref();

const app = createApp({ db, corsOrigins: env.CORS_ORIGINS });

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});

process.on("SIGTERM", () => {
  clearInterval(timer);
  server.close(() => {
    void close().finally(() => process.exit(0));
  });
});
