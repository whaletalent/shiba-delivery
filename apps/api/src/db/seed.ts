import { toCityKey } from "@shiba/shared";
import { count } from "drizzle-orm";
import type { Db } from "./client";
import { SEED_CATEGORIES, SEED_RESTAURANTS } from "./seed-data";
import {
  categories,
  menuSections,
  products,
  restaurants,
  reviews,
} from "./schema";

/** Inserts the demo catalogue. No-op when categories already has rows. */
export async function seed(db: Db): Promise<void> {
  const [existing] = await db.select({ n: count() }).from(categories);
  if (existing && existing.n > 0) return;

  await db.transaction(async (tx) => {
    const cats = await tx
      .insert(categories)
      .values(SEED_CATEGORIES)
      .returning();
    const categoryId = new Map(cats.map((c) => [c.slug, c.id]));

    for (const {
      sections,
      reviews: revs,
      category,
      ...r
    } of SEED_RESTAURANTS) {
      const [restaurant] = await tx
        .insert(restaurants)
        .values({
          ...r,
          cityKey: toCityKey(r.city),
          categoryId: categoryId.get(category)!,
        })
        .returning();
      const restaurantId = restaurant!.id;

      for (const [position, section] of sections.entries()) {
        const [row] = await tx
          .insert(menuSections)
          .values({ restaurantId, title: section.title, position })
          .returning();
        await tx
          .insert(products)
          .values(
            section.products.map((p) => ({ ...p, menuSectionId: row!.id })),
          );
      }

      await tx
        .insert(reviews)
        .values(revs.map((rev) => ({ ...rev, restaurantId })));
    }
  });
}
