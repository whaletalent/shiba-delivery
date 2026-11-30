import { toCityKey } from "@shiba/shared";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "../db/client";
import {
  categories,
  menuSections,
  products,
  restaurants,
  reviews,
} from "../db/schema";

export type RestaurantFilters = {
  city?: string;
  category?: string;
  q?: string;
};

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function ratingOf(average: string | null, count: number) {
  return {
    average:
      count === 0 || average === null
        ? null
        : Math.round(Number(average) * 10) / 10,
    count,
  };
}

function summarySelect(db: Db) {
  const stats = db
    .select({
      restaurantId: reviews.restaurantId,
      average: sql<string | null>`avg(${reviews.rating})`.as("average"),
      count: sql<number>`count(*)::int`.as("count"),
    })
    .from(reviews)
    .groupBy(reviews.restaurantId)
    .as("stats");

  return db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      description: restaurants.description,
      open: restaurants.open,
      deliveryFeeCents: restaurants.deliveryFeeCents,
      city: restaurants.city,
      state: restaurants.state,
      neighborhood: restaurants.neighborhood,
      street: restaurants.street,
      number: restaurants.number,
      image: restaurants.image,
      categorySlug: categories.slug,
      categoryTitle: categories.title,
      average: stats.average,
      count: sql<number>`coalesce(${stats.count}, 0)`,
    })
    .from(restaurants)
    .innerJoin(categories, eq(categories.id, restaurants.categoryId))
    .leftJoin(stats, eq(stats.restaurantId, restaurants.id));
}

type SummaryRow = Awaited<
  ReturnType<ReturnType<typeof summarySelect>["limit"]>
>[number];

function toSummary(row: SummaryRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    open: row.open,
    deliveryFeeCents: row.deliveryFeeCents,
    city: row.city,
    state: row.state,
    neighborhood: row.neighborhood,
    image: row.image,
    category: { slug: row.categorySlug, title: row.categoryTitle },
    rating: ratingOf(row.average, Number(row.count)),
  };
}

export async function listCategories(db: Db) {
  return db
    .select({
      id: categories.id,
      slug: categories.slug,
      title: categories.title,
      image: categories.image,
    })
    .from(categories)
    .orderBy(asc(categories.title));
}

export async function listCities(db: Db) {
  return db
    .selectDistinct({
      city: restaurants.city,
      state: restaurants.state,
      key: restaurants.cityKey,
    })
    .from(restaurants)
    .orderBy(asc(restaurants.city));
}

export async function listRestaurants(db: Db, filters: RestaurantFilters) {
  const conditions: SQL[] = [];
  if (filters.city) {
    conditions.push(eq(restaurants.cityKey, toCityKey(filters.city)));
  }
  if (filters.category) {
    conditions.push(eq(categories.slug, filters.category));
  }
  if (filters.q) {
    const pattern = `%${escapeLike(filters.q)}%`;
    conditions.push(
      or(
        ilike(restaurants.name, pattern),
        ilike(restaurants.description, pattern),
      )!,
    );
  }
  const rows = await summarySelect(db)
    .where(and(...conditions))
    .orderBy(desc(restaurants.open), asc(restaurants.name));
  return rows.map(toSummary);
}

export async function getRestaurant(db: Db, id: number) {
  const [row] = await summarySelect(db).where(eq(restaurants.id, id)).limit(1);
  if (!row) return null;

  const sectionRows = await db
    .select()
    .from(menuSections)
    .where(eq(menuSections.restaurantId, id))
    .orderBy(asc(menuSections.position), asc(menuSections.id));
  const productRows = await db
    .select({
      id: products.id,
      menuSectionId: products.menuSectionId,
      name: products.name,
      description: products.description,
      priceCents: products.priceCents,
      image: products.image,
    })
    .from(products)
    .innerJoin(menuSections, eq(menuSections.id, products.menuSectionId))
    .where(eq(menuSections.restaurantId, id))
    .orderBy(asc(products.id));
  const latestReviews = await db
    .select({
      id: reviews.id,
      customerName: reviews.customerName,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(eq(reviews.restaurantId, id))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(5);

  return {
    ...toSummary(row),
    street: row.street,
    number: row.number,
    menu: sectionRows.map((s) => ({
      id: s.id,
      title: s.title,
      products: productRows
        .filter((p) => p.menuSectionId === s.id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          priceCents: p.priceCents,
          image: p.image,
        })),
    })),
    latestReviews,
  };
}
