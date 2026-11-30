import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { orders, products, restaurants } from "../src/db/schema";
import { makeTestApp } from "./helpers";

type Panel = {
  restaurant: { id: number; name: string };
  orders: Record<string, { id: number; status: string }[]>;
};

describe("panel", () => {
  let ctx: Awaited<ReturnType<typeof makeTestApp>>;
  let restaurantId: number;
  let productId: number;
  let nowValue = new Date();

  beforeAll(async () => {
    ctx = await makeTestApp({ now: () => nowValue });
    const rs = await ctx.db.select().from(restaurants);
    restaurantId = rs.find((r) => r.name === "Los Sombreros")!.id;
    productId = (await ctx.db.select().from(products)).find(
      (p) => p.name === "Nacho",
    )!.id;
  });

  afterAll(async () => {
    await ctx.close();
  });

  const create = async () => {
    const res = await ctx.app.request("/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        restaurantId,
        customerName: "Ana Souza",
        phone: "(11) 98765-4321",
        address: {
          state: "SP",
          city: "São Paulo",
          neighborhood: "Brás",
          street: "Rua das Flores",
          number: "7731",
          cep: "01000-000",
        },
        items: [{ productId, quantity: 2, comment: "sem cebola" }],
      }),
    });
    const { publicId } = (await res.json()) as { publicId: string };
    const [row] = await ctx.db
      .select()
      .from(orders)
      .where(eq(orders.publicId, publicId));
    return row!;
  };

  const list = async (id = restaurantId) =>
    ctx.app.request(`/panel/restaurants/${id}/orders`);

  const patch = (id: number, status: unknown) =>
    ctx.app.request(`/panel/orders/${id}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });

  it("groups recent orders by status", async () => {
    const a = await create();
    const b = await create();
    await ctx.db
      .update(orders)
      .set({ status: "preparing" })
      .where(eq(orders.id, b.id));
    const body = (await (await list()).json()) as Panel;
    expect(body.restaurant).toEqual({
      id: restaurantId,
      name: "Los Sombreros",
    });
    expect(Object.keys(body.orders)).toEqual([
      "received",
      "preparing",
      "out_for_delivery",
      "delivered",
    ]);
    expect(body.orders.received!.map((o) => o.id)).toContain(a.id);
    expect(body.orders.preparing!.map((o) => o.id)).toEqual([b.id]);
    expect(body.orders.out_for_delivery).toEqual([]);
    expect(body.orders.delivered).toEqual([]);
  });

  it("returns 404 for an unknown restaurant", async () => {
    const res = await list(999999);
    expect(res.status).toBe(404);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "not_found",
    );
  });

  it("masks customer data", async () => {
    const order = await create();
    const res = await list();
    const text = JSON.stringify(await res.clone().json());
    for (const secret of [
      "11987654321",
      "987654321",
      "98765",
      "Rua das Flores",
      "7731",
      order.publicId,
    ]) {
      expect(text).not.toContain(secret);
    }
    const body = (await res.json()) as Panel;
    const found = Object.values(body.orders)
      .flat()
      .find((o) => o.id === order.id);
    expect(found).toMatchObject({
      number: order.id,
      customerFirstName: "Ana",
      neighborhood: "Brás",
      items: [{ name: "Nacho", quantity: 2, comment: "sem cebola" }],
    });
  });

  it("hides orders older than 24 hours", async () => {
    const order = await create();
    const real = nowValue;
    nowValue = new Date(order.createdAt.getTime() + 25 * 60 * 60 * 1000);
    const body = (await (await list()).json()) as Panel;
    nowValue = real;
    expect(
      Object.values(body.orders)
        .flat()
        .find((o) => o.id === order.id),
    ).toBeUndefined();
  });

  it("advances one step", async () => {
    const order = await create();
    const res = await patch(order.id, "preparing");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      id: order.id,
      status: "preparing",
    });
  });

  it("rejects skipping a status", async () => {
    const order = await create();
    const res = await patch(order.id, "out_for_delivery");
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "invalid_transition",
    );
    expect((await patch(order.id, "preparing")).status).toBe(200);
    expect((await patch(order.id, "preparing")).status).toBe(409);
  });

  it("rejects advancing a delivered order", async () => {
    const order = await create();
    await ctx.db
      .update(orders)
      .set({ status: "delivered" })
      .where(eq(orders.id, order.id));
    expect((await patch(order.id, "delivered")).status).toBe(409);
  });

  it("validates the body and the id", async () => {
    const order = await create();
    expect((await patch(order.id, "bogus")).status).toBe(400);
    expect((await patch(999999, "preparing")).status).toBe(404);
    expect((await patch("abc" as unknown as number, "preparing")).status).toBe(
      404,
    );
  });
});
