import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Db } from "./db/client";
import { notFound, onError } from "./errors";

export type AppDeps = {
  db: Db;
  corsOrigins: string[];
  now?: () => Date;
};

export function createApp(deps: AppDeps) {
  const app = new Hono()
    .use("*", cors({ origin: deps.corsOrigins }))
    .get("/health", (c) => c.json({ ok: true }));

  app.notFound(notFound);
  app.onError(onError);
  return app;
}

export type AppType = ReturnType<typeof createApp>;
