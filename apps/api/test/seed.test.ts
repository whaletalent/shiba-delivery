import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { count, eq } from "drizzle-orm";
import { toCityKey } from "@shiba/shared";
import { describe, expect, it } from "vitest";
import {
  categories,
  menuSections,
  products,
  restaurants,
  reviews,
} from "../src/db/schema";
import { seed } from "../src/db/seed";
import { makeTestApp } from "./helpers";

const imagePath = (img: string) =>
  fileURLToPath(new URL(`../../web/public/images/${img}`, import.meta.url));

describe("seed", () => {
  it("seeds idempotently with the expected data", async () => {
    const { db, close } = await makeTestApp({ seed: false });
    await seed(db);
    await seed(db);

    const [cats] = await db.select({ n: count() }).from(categories);
    expect(cats?.n).toBe(5);
    const rows = await db.select().from(restaurants);
    expect(rows).toHaveLength(9);
    expect(rows.filter((r) => r.state === "RJ")).toHaveLength(3);
    expect(rows.filter((r) => !r.open).map((r) => r.name)).toEqual([
      "Casa Natural",
    ]);
    for (const r of rows) {
      const n = (
        await db.select().from(reviews).where(eq(reviews.restaurantId, r.id))
      ).length;
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(4);
      expect(r.cityKey).toBe(toCityKey(r.city));
    }
    const sections = await db.select().from(menuSections);
    expect(sections.length).toBeGreaterThanOrEqual(9);
    const prods = await db.select().from(products);
    expect(prods).toHaveLength(18);
    for (const p of prods) expect(Number.isInteger(p.priceCents)).toBe(true);

    const cs = await db.select().from(categories);
    const images = [
      ...cs.map((c) => c.image),
      ...rows.map((r) => r.image),
      ...prods.map((p) => p.image),
    ];
    for (const img of images) expect(existsSync(imagePath(img))).toBe(true);
    await close();
  });
});
