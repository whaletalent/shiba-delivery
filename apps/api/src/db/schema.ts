import { ORDER_STATUSES } from "@shiba/shared";
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  image: text().notNull(),
});

export const restaurants = pgTable("restaurants", {
  id: serial().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  open: boolean().notNull().default(true),
  deliveryFeeCents: integer().notNull(),
  state: text().notNull(),
  city: text().notNull(),
  cityKey: text().notNull(),
  neighborhood: text().notNull(),
  street: text().notNull(),
  number: text().notNull(),
  image: text().notNull(),
  categoryId: integer()
    .notNull()
    .references(() => categories.id),
});

export const menuSections = pgTable("menu_sections", {
  id: serial().primaryKey(),
  restaurantId: integer()
    .notNull()
    .references(() => restaurants.id),
  title: text().notNull(),
  position: integer().notNull(),
});

export const products = pgTable("products", {
  id: serial().primaryKey(),
  menuSectionId: integer()
    .notNull()
    .references(() => menuSections.id),
  name: text().notNull(),
  description: text().notNull(),
  priceCents: integer().notNull(),
  image: text().notNull(),
});

const statusList = sql.raw(ORDER_STATUSES.map((s) => `'${s}'`).join(", "));

export const orders = pgTable(
  "orders",
  {
    id: serial().primaryKey(),
    publicId: uuid().notNull().defaultRandom().unique(),
    restaurantId: integer()
      .notNull()
      .references(() => restaurants.id),
    customerName: text().notNull(),
    phone: text().notNull(),
    state: text().notNull(),
    city: text().notNull(),
    neighborhood: text().notNull(),
    street: text().notNull(),
    number: text().notNull(),
    cep: text().notNull(),
    complement: text(),
    reference: text(),
    status: text({ enum: ORDER_STATUSES }).notNull().default("received"),
    subtotalCents: integer().notNull(),
    deliveryFeeCents: integer().notNull(),
    totalCents: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    statusChangedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("orders_status_check", sql`${t.status} in (${statusList})`)],
);

export const orderItems = pgTable("order_items", {
  id: serial().primaryKey(),
  orderId: integer()
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer()
    .notNull()
    .references(() => products.id),
  quantity: integer().notNull(),
  comment: text(),
  unitPriceCents: integer().notNull(),
});

export const reviews = pgTable(
  "reviews",
  {
    id: serial().primaryKey(),
    orderId: integer()
      .unique()
      .references(() => orders.id, { onDelete: "cascade" }),
    restaurantId: integer()
      .notNull()
      .references(() => restaurants.id),
    customerName: text().notNull(),
    rating: integer().notNull(),
    comment: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("reviews_rating_check", sql`${t.rating} between 1 and 5`)],
);
