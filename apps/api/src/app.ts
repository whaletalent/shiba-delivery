import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Db } from "./db/client";
import { notFound, onError } from "./errors";
import { catalogRoutes } from "./routes/catalog";
import { orderRoutes } from "./routes/orders";
import { panelRoutes } from "./routes/panel";

export type AppDeps = {
  db: Db;
  corsOrigins: string[];
  now?: () => Date;
};

export function createApp(deps: AppDeps) {
  const app = new Hono()
    .use("*", cors({ origin: deps.corsOrigins }))
    .get("/health", (c) => c.json({ ok: true }))
    .route("/", catalogRoutes(deps.db))
    .route("/", orderRoutes(deps.db, deps.now ?? (() => new Date())))
    .route("/", panelRoutes(deps.db, deps.now ?? (() => new Date())));

  app.notFound(notFound);
  app.onError(onError);
  return app;
}

export type AppType = ReturnType<typeof createApp>;
