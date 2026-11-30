import type { MiddlewareHandler } from "hono";
import { apiError } from "../errors";

/** In-memory fixed-window limiter keyed by the first `x-forwarded-for` entry. */
export function rateLimit(opts: {
  limit: number;
  windowMs: number;
  now?: () => number;
}): MiddlewareHandler {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const now = opts.now ?? Date.now;

  return async (c, next) => {
    const t = now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= t) buckets.delete(key);
    }
    const key =
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const bucket = buckets.get(key) ?? { count: 0, resetAt: t + opts.windowMs };
    bucket.count += 1;
    buckets.set(key, bucket);
    if (bucket.count > opts.limit) {
      return apiError(c, 429, "rate_limited", "Too many requests");
    }
    await next();
  };
}
