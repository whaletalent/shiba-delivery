import type { InferResponseType } from "hono/client";
import type { api } from "@/lib/api";

export type PanelData = InferResponseType<
  (typeof api.panel.restaurants)[":id"]["orders"]["$get"],
  200
>;

export type PanelOrder = PanelData["orders"][keyof PanelData["orders"]][number];
