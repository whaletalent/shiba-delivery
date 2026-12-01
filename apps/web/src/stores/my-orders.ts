import { create } from "zustand";
import { persist } from "zustand/middleware";

export type MyOrder = {
  publicId: string;
  restaurantName: string;
  createdAt: string;
};

const MAX_ORDERS = 20;
/** The API deletes orders after 48 h; links older than that are dead. */
export const ORDER_TTL_MS = 48 * 60 * 60 * 1000;

export function pruneExpired(
  orders: MyOrder[],
  now: number = Date.now(),
): MyOrder[] {
  return orders.filter(
    (o) => now - new Date(o.createdAt).getTime() < ORDER_TTL_MS,
  );
}

type MyOrdersState = {
  orders: MyOrder[];
  add: (order: MyOrder) => void;
};

export const useMyOrdersStore = create<MyOrdersState>()(
  persist(
    (set) => ({
      orders: [],
      add: (order) =>
        set((s) =>
          s.orders.some((o) => o.publicId === order.publicId)
            ? s
            : {
                orders: pruneExpired([order, ...s.orders]).slice(0, MAX_ORDERS),
              },
        ),
    }),
    {
      name: "shiba-orders",
      partialize: ({ orders }) => ({ orders }),
      merge: (persisted, current) => ({
        ...current,
        orders: pruneExpired(
          (persisted as Partial<MyOrdersState> | undefined)?.orders ?? [],
        ),
      }),
    },
  ),
);
