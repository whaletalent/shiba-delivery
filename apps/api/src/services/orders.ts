import type { OrderInput, OrderStatus } from "@shiba/shared";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { Db } from "../db/client";
import {
  menuSections,
  orderItems,
  orders,
  products,
  restaurants,
  reviews,
} from "../db/schema";
import { firstName } from "./customer";

export type CreateOrderResult =
  | { ok: true; publicId: string }
  | {
      ok: false;
      error: "not_found" | "restaurant_closed" | "product_not_in_restaurant";
    };

export async function createOrder(
  db: Db,
  input: OrderInput,
  now: Date,
): Promise<CreateOrderResult> {
  return db.transaction(async (tx): Promise<CreateOrderResult> => {
    const [restaurant] = await tx
      .select({
        id: restaurants.id,
        open: restaurants.open,
        deliveryFeeCents: restaurants.deliveryFeeCents,
      })
      .from(restaurants)
      .where(eq(restaurants.id, input.restaurantId))
      .limit(1);
    if (!restaurant) return { ok: false, error: "not_found" };
    if (!restaurant.open) return { ok: false, error: "restaurant_closed" };

    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const rows = await tx
      .select({ id: products.id, priceCents: products.priceCents })
      .from(products)
      .innerJoin(menuSections, eq(menuSections.id, products.menuSectionId))
      .where(
        and(
          inArray(products.id, productIds),
          eq(menuSections.restaurantId, restaurant.id),
        ),
      );
    const prices = new Map(rows.map((r) => [r.id, r.priceCents]));
    if (productIds.some((id) => !prices.has(id))) {
      return { ok: false, error: "product_not_in_restaurant" };
    }

    const lines = input.items.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      comment: i.comment ?? null,
      unitPriceCents: prices.get(i.productId)!,
    }));
    const subtotalCents = lines.reduce(
      (sum, l) => sum + l.unitPriceCents * l.quantity,
      0,
    );
    const { address } = input;
    const [order] = await tx
      .insert(orders)
      .values({
        restaurantId: restaurant.id,
        customerName: input.customerName,
        phone: input.phone,
        state: address.state,
        city: address.city,
        neighborhood: address.neighborhood,
        street: address.street,
        number: address.number,
        cep: address.cep,
        complement: address.complement ?? null,
        reference: address.reference ?? null,
        subtotalCents,
        deliveryFeeCents: restaurant.deliveryFeeCents,
        totalCents: subtotalCents + restaurant.deliveryFeeCents,
        createdAt: now,
        statusChangedAt: now,
      })
      .returning({ id: orders.id, publicId: orders.publicId });
    await tx
      .insert(orderItems)
      .values(lines.map((l) => ({ ...l, orderId: order!.id })));
    return { ok: true, publicId: order!.publicId };
  });
}

export async function getOrder(db: Db, publicId: string) {
  const [order] = await db
    .select({
      id: orders.id,
      publicId: orders.publicId,
      status: orders.status,
      createdAt: orders.createdAt,
      statusChangedAt: orders.statusChangedAt,
      restaurantId: restaurants.id,
      restaurantName: restaurants.name,
      restaurantImage: restaurants.image,
      subtotalCents: orders.subtotalCents,
      deliveryFeeCents: orders.deliveryFeeCents,
      totalCents: orders.totalCents,
      city: orders.city,
      neighborhood: orders.neighborhood,
    })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .where(eq(orders.publicId, publicId))
    .limit(1);
  if (!order) return null;

  const items = await db
    .select({
      productId: orderItems.productId,
      name: products.name,
      quantity: orderItems.quantity,
      comment: orderItems.comment,
      unitPriceCents: orderItems.unitPriceCents,
    })
    .from(orderItems)
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.id));
  const [review] = await db
    .select({
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(eq(reviews.orderId, order.id))
    .limit(1);

  return {
    publicId: order.publicId,
    number: order.id,
    status: order.status,
    createdAt: order.createdAt,
    statusChangedAt: order.statusChangedAt,
    restaurant: {
      id: order.restaurantId,
      name: order.restaurantName,
      image: order.restaurantImage,
    },
    items,
    subtotalCents: order.subtotalCents,
    deliveryFeeCents: order.deliveryFeeCents,
    totalCents: order.totalCents,
    delivery: { city: order.city, neighborhood: order.neighborhood },
    review: review ?? null,
  };
}

export type CreateReviewResult =
  | {
      ok: true;
      review: { rating: number; comment: string | null; createdAt: Date };
    }
  | {
      ok: false;
      error: "not_found" | "order_not_delivered" | "already_reviewed";
    };

export async function createReview(
  db: Db,
  publicId: string,
  input: { rating: number; comment?: string },
  now: Date,
): Promise<CreateReviewResult> {
  const [order] = await db
    .select({
      id: orders.id,
      restaurantId: orders.restaurantId,
      customerName: orders.customerName,
      status: orders.status,
    })
    .from(orders)
    .where(eq(orders.publicId, publicId))
    .limit(1);
  if (!order) return { ok: false, error: "not_found" };
  if ((order.status as OrderStatus) !== "delivered") {
    return { ok: false, error: "order_not_delivered" };
  }
  // The unique constraint on orderId makes concurrent duplicates a no-op.
  const [review] = await db
    .insert(reviews)
    .values({
      orderId: order.id,
      restaurantId: order.restaurantId,
      customerName: firstName(order.customerName),
      rating: input.rating,
      comment: input.comment ?? null,
      createdAt: now,
    })
    .onConflictDoNothing({ target: reviews.orderId })
    .returning({
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
    });
  if (!review) return { ok: false, error: "already_reviewed" };
  return { ok: true, review };
}
