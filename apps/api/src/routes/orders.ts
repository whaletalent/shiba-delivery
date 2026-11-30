import { zValidator } from "@hono/zod-validator";
import { orderInputSchema, reviewInputSchema } from "@shiba/shared";
import { Hono } from "hono";
import { z } from "zod";
import type { Db } from "../db/client";
import { apiError } from "../errors";
import { createOrder, createReview, getOrder } from "../services/orders";

const uuidSchema = z.uuid();

const validationHook = (
  result: { success: boolean; error?: { message: string } },
  c: Parameters<typeof apiError>[0],
) => {
  if (!result.success) {
    return apiError(c, 400, "validation_error", result.error!.message);
  }
};

export function orderRoutes(db: Db, now: () => Date) {
  return new Hono()
    .post(
      "/orders",
      zValidator("json", orderInputSchema, validationHook),
      async (c) => {
        const result = await createOrder(db, c.req.valid("json"), now());
        if (result.ok) return c.json({ publicId: result.publicId }, 201);
        switch (result.error) {
          case "not_found":
            return apiError(c, 404, "not_found", "Restaurant not found");
          case "restaurant_closed":
            return apiError(
              c,
              409,
              "restaurant_closed",
              "Restaurant is closed",
            );
          case "product_not_in_restaurant":
            return apiError(
              c,
              422,
              "product_not_in_restaurant",
              "A product does not belong to this restaurant",
            );
        }
      },
    )
    .get("/orders/:publicId", async (c) => {
      const publicId = c.req.param("publicId");
      const order = uuidSchema.safeParse(publicId).success
        ? await getOrder(db, publicId)
        : null;
      if (!order) return apiError(c, 404, "not_found", "Order not found");
      return c.json(order);
    })
    .post(
      "/orders/:publicId/review",
      zValidator("json", reviewInputSchema, validationHook),
      async (c) => {
        const publicId = c.req.param("publicId");
        if (!uuidSchema.safeParse(publicId).success) {
          return apiError(c, 404, "not_found", "Order not found");
        }
        const result = await createReview(
          db,
          publicId,
          c.req.valid("json"),
          now(),
        );
        if (result.ok) return c.json(result.review, 201);
        switch (result.error) {
          case "not_found":
            return apiError(c, 404, "not_found", "Order not found");
          case "order_not_delivered":
            return apiError(
              c,
              409,
              "order_not_delivered",
              "Order has not been delivered yet",
            );
          case "already_reviewed":
            return apiError(
              c,
              409,
              "already_reviewed",
              "Order already reviewed",
            );
        }
      },
    );
}
