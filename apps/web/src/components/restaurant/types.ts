import type { InferResponseType } from "hono/client";
import type { api } from "@/lib/api";

export type RestaurantDetail = InferResponseType<
  (typeof api.restaurants)[":id"]["$get"],
  200
>;
export type Product = RestaurantDetail["menu"][number]["products"][number];
