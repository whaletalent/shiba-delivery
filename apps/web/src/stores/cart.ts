import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartRestaurant = {
  id: number;
  name: string;
  deliveryFeeCents: number;
};

export type CartItem = {
  key: string;
  productId: number;
  name: string;
  description: string;
  priceCents: number;
  image: string;
  quantity: number;
  comment?: string;
};

type CartState = {
  restaurant: CartRestaurant | null;
  items: CartItem[];
  addItem: (
    restaurant: CartRestaurant,
    item: Omit<CartItem, "key">,
  ) => "added" | "needs_replace";
  replaceWith: (
    restaurant: CartRestaurant,
    item: Omit<CartItem, "key">,
  ) => void;
  removeItem: (key: string) => void;
  clear: () => void;
};

const withKey = (item: Omit<CartItem, "key">): CartItem => ({
  ...item,
  key: crypto.randomUUID(),
});

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurant: null,
      items: [],
      addItem: (restaurant, item) => {
        const { restaurant: current, items } = get();
        if (current && items.length > 0 && current.id !== restaurant.id) {
          return "needs_replace";
        }
        set({ restaurant, items: [...items, withKey(item)] });
        return "added";
      },
      replaceWith: (restaurant, item) =>
        set({ restaurant, items: [withKey(item)] }),
      removeItem: (key) => {
        const items = get().items.filter((i) => i.key !== key);
        set(items.length === 0 ? { items, restaurant: null } : { items });
      },
      clear: () => set({ restaurant: null, items: [] }),
    }),
    {
      name: "shiba-cart",
      partialize: ({ restaurant, items }) => ({ restaurant, items }),
    },
  ),
);

export const selectSubtotalCents = (s: Pick<CartState, "items">): number =>
  s.items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

export const selectTotalCents = (
  s: Pick<CartState, "items" | "restaurant">,
): number =>
  s.items.length === 0
    ? 0
    : selectSubtotalCents(s) + (s.restaurant?.deliveryFeeCents ?? 0);
