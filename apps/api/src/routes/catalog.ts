import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import type { Db } from "../db/client";
import { apiError } from "../errors";
import { parseId } from "./params";
import {
  getRestaurant,
  listCategories,
  listCities,
  listRestaurants,
} from "../queries/restaurants";

const restaurantsQuery = z.object({
  city: z.string().optional(),
  category: z.string().optional(),
  q: z.string().trim().optional(),
});

export function catalogRoutes(db: Db) {
  return new Hono()
    .get("/categories", async (c) => c.json(await listCategories(db)))
    .get("/cities", async (c) => c.json(await listCities(db)))
    .get(
      "/restaurants",
      zValidator("query", restaurantsQuery, (result, c) => {
        if (!result.success) {
          return apiError(c, 400, "validation_error", result.error.message);
        }
      }),
      async (c) => c.json(await listRestaurants(db, c.req.valid("query"))),
    )
    .get("/restaurants/:id", async (c) => {
      const id = parseId(c.req.param("id"));
      const restaurant = id === null ? null : await getRestaurant(db, id);
      if (!restaurant) {
        return apiError(c, 404, "not_found", "Restaurant not found");
      }
      return c.json(restaurant);
    });
}
