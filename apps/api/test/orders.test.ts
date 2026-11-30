import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { orders, products, restaurants } from "../src/db/schema";
import { makeTestApp } from "./helpers";

describe("orders", () => {
  let ctx: Awaited<ReturnType<typeof makeTestApp>>;
  let restaurantId: number;
  let otherRestaurantId: number;
  let closedId: number;
  let productA: number;
  let productB: number;
  let foreignProduct: number;

  const productByName = async (name: string, rid: number) => {
    const all = await ctx.db.select().from(products);
    void rid;
    return all.find((p) => p.name === name)!;
  };

  beforeAll(async () => {
    ctx = await makeTestApp();
    const rs = await ctx.db.select().from(restaurants);
    const sombreros = rs.find((r) => r.name === "Los Sombreros")!;
    closedId = rs.find((r) => r.name === "Casa Natural")!.id;
    otherRestaurantId = rs.find((r) => r.open && r.id !== sombreros.id)!.id;
    restaurantId = sombreros.id;
    productA = (await productByName("Nacho Guacamole", restaurantId)).id;
    productB = (await productByName("Nacho", restaurantId)).id;
    await ctx.db
      .update(products)
      .set({ priceCents: 2500 })
      .where(eq(products.id, productB));
    const all = await ctx.db.select().from(products);
    foreignProduct = all.find(
      (p) => p.id !== productA && p.id !== productB,
    )!.id;
  });

  afterAll(async () => {
    await ctx.close();
  });

  const body = (over: Record<string, unknown> = {}) => ({
    restaurantId,
    customerName: "Ana Souza",
    phone: "(11) 98765-4321",
    address: {
      state: "SP",
      city: "São Paulo",
      neighborhood: "Brás",
      street: "Rua das Flores",
      number: "10",
      cep: "01000-000",
    },
    items: [
      { productId: productA, quantity: 2 },
      { productId: productB, quantity: 1 },
    ],
    ...over,
  });

  const post = (path: string, payload: unknown) =>
    ctx.app.request(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

  const create = async (over: Record<string, unknown> = {}) => {
    const res = await post("/orders", body(over));
    return { res, json: (await res.json()) as { publicId: string } };
  };

  it("creates an order with server-side prices", async () => {
    const { res, json } = await create();
    expect(res.status).toBe(201);
    const page = await (
      await ctx.app.request(`/orders/${json.publicId}`)
    ).json();
    expect(page).toMatchObject({
      status: "received",
      subtotalCents: 6300,
      deliveryFeeCents: 550,
      totalCents: 6850,
      restaurant: { id: restaurantId, name: "Los Sombreros" },
      delivery: { city: "São Paulo", neighborhood: "Brás" },
      review: null,
    });
    expect(page.items).toEqual([
      {
        productId: productA,
        name: "Nacho Guacamole",
        quantity: 2,
        comment: null,
        unitPriceCents: 1900,
      },
      {
        productId: productB,
        name: "Nacho",
        quantity: 1,
        comment: null,
        unitPriceCents: 2500,
      },
    ]);
  });

  it("rejects a closed restaurant", async () => {
    const { res, json } = await create({ restaurantId: closedId });
    expect(res.status).toBe(409);
    expect(json).toMatchObject({ error: { code: "restaurant_closed" } });
  });

  it("returns 404 for an unknown restaurant", async () => {
    const { res, json } = await create({ restaurantId: 999999 });
    expect(res.status).toBe(404);
    expect(json).toMatchObject({ error: { code: "not_found" } });
  });

  it("rejects a product from another restaurant", async () => {
    const before = (await ctx.db.select().from(orders)).length;
    const { res, json } = await create({
      restaurantId: otherRestaurantId,
      items: [
        { productId: foreignProduct, quantity: 1 },
        { productId: productA, quantity: 1 },
      ],
    });
    expect(res.status).toBe(422);
    expect(json).toMatchObject({
      error: { code: "product_not_in_restaurant" },
    });
    expect((await ctx.db.select().from(orders)).length).toBe(before);
  });

  it("rejects invalid input", async () => {
    const { res, json } = await create({
      items: [{ productId: productA, quantity: 31 }],
    });
    expect(res.status).toBe(400);
    expect(json).toMatchObject({ error: { code: "validation_error" } });
  });

  it("rejects a malformed JSON body", async () => {
    const res = await ctx.app.request("/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{nope",
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: { code: "validation_error" },
    });
  });

  it("returns 404 for a malformed public id", async () => {
    const res = await ctx.app.request("/orders/not-a-uuid");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "not_found" } });
  });

  it("does not expose phone or street on the order page", async () => {
    const { json } = await create();
    const page = await (
      await ctx.app.request(`/orders/${json.publicId}`)
    ).json();
    const text = JSON.stringify(page);
    // top-level `number` is the order number, so only delivery is checked for it
    for (const key of ["phone", "street", "cep"]) {
      expect(Object.keys(page)).not.toContain(key);
    }
    for (const key of ["phone", "street", "number", "cep"]) {
      expect(Object.keys(page.delivery)).not.toContain(key);
    }
    expect(text).not.toContain("Rua das Flores");
    expect(text).not.toContain("987654321");
  });

  it("rejects a review before delivery", async () => {
    const { json } = await create();
    const res = await post(`/orders/${json.publicId}/review`, { rating: 5 });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      error: { code: "order_not_delivered" },
    });
  });

  it("accepts one review after delivery", async () => {
    const { json } = await create();
    await ctx.db
      .update(orders)
      .set({ status: "delivered" })
      .where(eq(orders.publicId, json.publicId));
    const countOf = async () =>
      (await (await ctx.app.request(`/restaurants/${restaurantId}`)).json())
        .rating.count as number;
    const before = await countOf();

    const res = await post(`/orders/${json.publicId}/review`, {
      rating: 4,
      comment: "Bom",
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ rating: 4, comment: "Bom" });
    expect(await countOf()).toBe(before + 1);

    const again = await post(`/orders/${json.publicId}/review`, { rating: 5 });
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({
      error: { code: "already_reviewed" },
    });

    const page = await (
      await ctx.app.request(`/orders/${json.publicId}`)
    ).json();
    expect(page.review).toMatchObject({ rating: 4, comment: "Bom" });
    const detail = await (
      await ctx.app.request(`/restaurants/${restaurantId}`)
    ).json();
    expect(detail.latestReviews[0].customerName).toBe("Ana");
  });
});
