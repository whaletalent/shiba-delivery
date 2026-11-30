import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  categories,
  menuSections,
  products,
  restaurants,
  reviews,
} from "../src/db/schema";
import { makeTestApp } from "./helpers";

type Summary = {
  id: number;
  name: string;
  state: string;
  category: { slug: string; title: string };
  rating: { average: number | null; count: number };
};

describe("catalog", () => {
  let ctx: Awaited<ReturnType<typeof makeTestApp>>;

  beforeAll(async () => {
    ctx = await makeTestApp();
  });

  afterAll(async () => {
    await ctx.close();
  });

  const get = async <T>(path: string) => {
    const res = await ctx.app.request(path);
    return { res, body: (await res.json()) as T };
  };

  it("lists five categories ordered by title", async () => {
    const { body } =
      await get<{ title: string; slug: string }[]>("/categories");
    expect(body).toHaveLength(5);
    const titles = body.map((c) => c.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
    expect(body[0]).toHaveProperty("image");
  });

  it("lists the two cities", async () => {
    const { body } = await get("/cities");
    expect(body).toEqual([
      { city: "Rio de Janeiro", state: "RJ", key: "rio de janeiro" },
      { city: "São Paulo", state: "SP", key: "sao paulo" },
    ]);
  });

  it("matches city regardless of accents", async () => {
    const { body } = await get<Summary[]>("/restaurants?city=SAO%20PAULO");
    expect(body).toHaveLength(6);
    expect(body.every((r) => r.state === "SP")).toBe(true);
  });

  it("filters by category", async () => {
    const { body } = await get<Summary[]>("/restaurants?category=japonesa");
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((r) => r.category.slug === "japonesa")).toBe(true);
  });

  it("searches name and description", async () => {
    const { body } = await get<Summary[]>("/restaurants?q=sushi");
    expect(body.map((r) => r.name)).toContain("Sushi Eterno");
  });

  it("escapes LIKE wildcards", async () => {
    const { body } = await get("/restaurants?q=%25");
    expect(body).toEqual([]);
  });

  it("computes rating average and count", async () => {
    const [cat] = await ctx.db.select().from(categories).limit(1);
    const [r] = await ctx.db
      .insert(restaurants)
      .values({
        name: "Rated Place",
        description: "Test",
        deliveryFeeCents: 500,
        state: "SP",
        city: "São Paulo",
        cityKey: "sao paulo",
        neighborhood: "Centro",
        street: "Rua A",
        number: "1",
        image: "restaurants/x.webp",
        categoryId: cat!.id,
      })
      .returning();
    await ctx.db.insert(reviews).values([
      { restaurantId: r!.id, customerName: "Ana Souza", rating: 4 },
      { restaurantId: r!.id, customerName: "Bia Lima", rating: 5 },
    ]);
    const [sec] = await ctx.db
      .insert(menuSections)
      .values({ restaurantId: r!.id, title: "Mains", position: 1 })
      .returning();
    await ctx.db.insert(products).values({
      menuSectionId: sec!.id,
      name: "Dish",
      description: "Tasty",
      priceCents: 2590,
      image: "products/d.webp",
    });

    const list = await get<Summary[]>("/restaurants?q=Rated%20Place");
    expect(list.body[0]!.rating).toEqual({ average: 4.5, count: 2 });

    const detail = await get<{
      rating: { average: number | null; count: number };
      latestReviews: { customerName: string }[];
      menu: { title: string; products: { priceCents: number }[] }[];
    }>(`/restaurants/${r!.id}`);
    expect(detail.body.rating).toEqual({ average: 4.5, count: 2 });
    expect(detail.body.latestReviews).toHaveLength(2);
  });

  it("returns menu grouped by section with integer prices", async () => {
    const { body: list } = await get<Summary[]>("/restaurants");
    const { res, body } = await get<{
      street: string;
      menu: { id: number; title: string; products: { priceCents: number }[] }[];
      latestReviews: unknown[];
    }>(`/restaurants/${list[0]!.id}`);
    expect(res.status).toBe(200);
    expect(body.street).toBeTruthy();
    expect(body.menu.length).toBeGreaterThan(0);
    for (const section of body.menu) {
      expect(section.products.length).toBeGreaterThan(0);
      for (const p of section.products) {
        expect(Number.isInteger(p.priceCents)).toBe(true);
      }
    }
    expect(body.latestReviews.length).toBeLessThanOrEqual(5);
  });

  it("returns 404 for unknown restaurant", async () => {
    for (const id of ["999", "abc"]) {
      const { res, body } = await get(`/restaurants/${id}`);
      expect(res.status).toBe(404);
      expect(body).toMatchObject({ error: { code: "not_found" } });
    }
  });

  it("returns 404 for an out-of-range restaurant id", async () => {
    for (const id of ["99999999999", "0", "2147483648"]) {
      const { res, body } = await get(`/restaurants/${id}`);
      expect(res.status).toBe(404);
      expect(body).toMatchObject({ error: { code: "not_found" } });
    }
  });
});
