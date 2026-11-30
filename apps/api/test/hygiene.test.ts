import { count } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { orders, restaurants, reviews } from "../src/db/schema";
import { cleanupOldOrders } from "../src/services/cleanup";
import { makeTestApp } from "./helpers";

const HOUR = 3_600_000;

describe("hygiene", () => {
  let ctx: Awaited<ReturnType<typeof makeTestApp>>;

  beforeAll(async () => {
    ctx = await makeTestApp({ corsOrigins: ["http://localhost:5173"] });
  });

  afterAll(async () => {
    await ctx.close();
  });

  it("deletes orders older than 48 hours and keeps seeded reviews", async () => {
    const now = new Date("2026-01-10T12:00:00Z");
    const [restaurant] = await ctx.db.select().from(restaurants).limit(1);
    const [{ n: seededReviews }] = await ctx.db
      .select({ n: count() })
      .from(reviews);

    const base = {
      restaurantId: restaurant!.id,
      customerName: "Ana Souza",
      phone: "(11) 98765-4321",
      state: "SP",
      city: "São Paulo",
      neighborhood: "Brás",
      street: "Rua das Flores",
      number: "10",
      cep: "01000-000",
      subtotalCents: 800,
      deliveryFeeCents: 200,
      totalCents: 1000,
    };
    const [old] = await ctx.db
      .insert(orders)
      .values({ ...base, createdAt: new Date(now.getTime() - 49 * HOUR) })
      .returning();
    await ctx.db
      .insert(orders)
      .values({ ...base, createdAt: new Date(now.getTime() - HOUR) });
    await ctx.db.insert(reviews).values({
      orderId: old!.id,
      restaurantId: restaurant!.id,
      customerName: "Ana",
      rating: 5,
    });

    expect(await cleanupOldOrders(ctx.db, now)).toBe(1);
    const [{ n: remainingOrders }] = await ctx.db
      .select({ n: count() })
      .from(orders);
    expect(remainingOrders).toBe(1);
    const [{ n: remainingReviews }] = await ctx.db
      .select({ n: count() })
      .from(reviews);
    expect(remainingReviews).toBe(seededReviews);
  });

  it("rate limits order creation per IP", async () => {
    const post = (ip: string) =>
      ctx.app.request("/orders", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: "{}",
      });
    for (let i = 0; i < 20; i++) {
      expect((await post("1.1.1.1")).status).not.toBe(429);
    }
    const limited = await post("1.1.1.1, 9.9.9.9");
    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({
      error: { code: "rate_limited" },
    });
    expect((await post("2.2.2.2")).status).not.toBe(429);
  });

  it("allows configured CORS origins only", async () => {
    const ok = await ctx.app.request("/health", {
      headers: { origin: "http://localhost:5173" },
    });
    expect(ok.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );
    const bad = await ctx.app.request("/health", {
      headers: { origin: "https://evil.example" },
    });
    expect(bad.headers.get("access-control-allow-origin")).toBeNull();
  });
});
