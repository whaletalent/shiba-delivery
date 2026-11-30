import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Db } from "./db/client";
import { notFound, onError } from "./errors";
import { rateLimit } from "./middleware/rate-limit";
import { catalogRoutes } from "./routes/catalog";
import { orderRoutes } from "./routes/orders";
import { panelRoutes } from "./routes/panel";

export type AppDeps = {
  db: Db;
  corsOrigins: string[];
  now?: () => Date;
};

export function createApp(deps: AppDeps) {
  const now = deps.now ?? (() => new Date());
  const limiter = rateLimit({ limit: 20, windowMs: 600_000 });
  const app = new Hono()
    .use(
      "*",
      cors({
        origin: (origin) => (deps.corsOrigins.includes(origin) ? origin : null),
      }),
    )
    .use("/orders", async (c, next) =>
      c.req.method === "POST" ? limiter(c, next) : next(),
    )
    .use("/orders/:publicId/review", async (c, next) =>
      c.req.method === "POST" ? limiter(c, next) : next(),
    )
    .get("/health", (c) => c.json({ ok: true }))
    .route("/", catalogRoutes(deps.db))
    .route("/", orderRoutes(deps.db, now))
    .route("/", panelRoutes(deps.db, now));

  app.notFound(notFound);
  app.onError(onError);
  return app;
}

export type AppType = ReturnType<typeof createApp>;
