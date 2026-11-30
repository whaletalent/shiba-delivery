import type { InferResponseType } from "hono/client";
import type { api } from "@/lib/api";

export type OrderView = InferResponseType<
  (typeof api.orders)[":publicId"]["$get"],
  200
>;
