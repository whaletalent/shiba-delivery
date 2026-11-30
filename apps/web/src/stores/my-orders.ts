import { create } from "zustand";
import { persist } from "zustand/middleware";

export type MyOrder = {
  publicId: string;
  restaurantName: string;
  createdAt: string;
};

const MAX_ORDERS = 20;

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
            : { orders: [order, ...s.orders].slice(0, MAX_ORDERS) },
        ),
    }),
    { name: "shiba-orders", partialize: ({ orders }) => ({ orders }) },
  ),
);
