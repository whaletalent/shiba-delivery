import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { createDb } from "./db/client";
import { loadEnv } from "./env";

const env = loadEnv();
const { db, migrate } = await createDb(env.DATABASE_URL);
await migrate();

const app = createApp({ db, corsOrigins: env.CORS_ORIGINS });

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});
