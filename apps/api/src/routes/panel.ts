import { zValidator } from "@hono/zod-validator";
import { nextStatus, ORDER_STATUSES, type OrderStatus } from "@shiba/shared";
import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { Db } from "../db/client";
import { orderItems, orders, products, restaurants } from "../db/schema";
import { apiError } from "../errors";
import { firstName } from "../services/customer";
import { parseId } from "./params";

const DAY_MS = 24 * 60 * 60 * 1000;

const statusBodySchema = z.object({ status: z.enum(ORDER_STATUSES) });

const validationHook = (
  result: { success: boolean; error?: { message: string } },
  c: Parameters<typeof apiError>[0],
) => {
  if (!result.success) {
    return apiError(c, 400, "validation_error", result.error!.message);
  }
};

type OrderRow = typeof orders.$inferSelect;
type PanelItem = { name: string; quantity: number; comment: string | null };

function toPanelOrder(row: OrderRow, items: PanelItem[]) {
  return {
    id: row.id,
    number: row.id,
    status: row.status,
    customerFirstName: firstName(row.customerName),
    neighborhood: row.neighborhood,
    items,
    totalCents: row.totalCents,
    createdAt: row.createdAt,
    statusChangedAt: row.statusChangedAt,
  };
}

async function itemsByOrder(db: Db, orderIds: number[]) {
  const map = new Map<number, PanelItem[]>();
  if (orderIds.length === 0) return map;
  const rows = await db
    .select({
      orderId: orderItems.orderId,
      name: products.name,
      quantity: orderItems.quantity,
      comment: orderItems.comment,
    })
    .from(orderItems)
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(inArray(orderItems.orderId, orderIds))
    .orderBy(asc(orderItems.id));
  for (const { orderId, ...item } of rows) {
    const list = map.get(orderId) ?? [];
    list.push(item);
    map.set(orderId, list);
  }
  return map;
}

export function panelRoutes(db: Db, now: () => Date) {
  return new Hono()
    .get("/panel/restaurants/:id/orders", async (c) => {
      const id = parseId(c.req.param("id"));
      const [restaurant] =
        id === null
          ? []
          : await db
              .select({ id: restaurants.id, name: restaurants.name })
              .from(restaurants)
              .where(eq(restaurants.id, id));
      if (!restaurant) {
        return apiError(c, 404, "not_found", "Restaurant not found");
      }
      const since = new Date(now().getTime() - DAY_MS);
      const rows = await db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.restaurantId, restaurant.id),
            gte(orders.createdAt, since),
          ),
        )
        .orderBy(asc(orders.createdAt), asc(orders.id));
      const items = await itemsByOrder(
        db,
        rows.map((r) => r.id),
      );
      const grouped = Object.fromEntries(
        ORDER_STATUSES.map((s) => [s, []]),
      ) as unknown as Record<OrderStatus, ReturnType<typeof toPanelOrder>[]>;
      for (const row of rows) {
        grouped[row.status].push(toPanelOrder(row, items.get(row.id) ?? []));
      }
      return c.json({ restaurant, orders: grouped });
    })
    .patch(
      "/panel/orders/:id/status",
      zValidator("json", statusBodySchema, validationHook),
      async (c) => {
        const id = parseId(c.req.param("id"));
        const [current] =
          id === null
            ? []
            : await db.select().from(orders).where(eq(orders.id, id));
        if (!current) return apiError(c, 404, "not_found", "Order not found");

        const { status } = c.req.valid("json");
        const invalid = () =>
          apiError(
            c,
            409,
            "invalid_transition",
            `Cannot move order from ${current.status} to ${status}`,
          );
        if (status !== nextStatus(current.status)) return invalid();

        const [updated] = await db
          .update(orders)
          .set({ status, statusChangedAt: now() })
          .where(
            and(eq(orders.id, current.id), eq(orders.status, current.status)),
          )
          .returning();
        if (!updated) return invalid();

        const items = await itemsByOrder(db, [updated.id]);
        return c.json(toPanelOrder(updated, items.get(updated.id) ?? []));
      },
    );
}
