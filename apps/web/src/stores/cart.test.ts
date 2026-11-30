import { beforeEach, describe, expect, it } from "vitest";
import {
  selectSubtotalCents,
  selectTotalCents,
  useCartStore,
  type CartRestaurant,
} from "./cart";

const r1: CartRestaurant = {
  id: 1,
  name: "Shiba Sushi",
  deliveryFeeCents: 550,
};
const r2: CartRestaurant = { id: 2, name: "Neko Ramen", deliveryFeeCents: 300 };
const item = {
  productId: 10,
  name: "Combo",
  description: "12 pieces",
  priceCents: 1900,
  image: "combo.jpg",
  quantity: 2,
};

beforeEach(() => {
  localStorage.clear();
  useCartStore.getState().clear();
});

describe("cart store", () => {
  it("keeps two lines when the same product is added twice", () => {
    const { addItem } = useCartStore.getState();
    expect(addItem(r1, item)).toBe("added");
    expect(addItem(r1, item)).toBe("added");
    const { items } = useCartStore.getState();
    expect(items).toHaveLength(2);
    expect(items[0]?.key).not.toBe(items[1]?.key);
  });

  it("returns needs_replace for another restaurant and leaves state untouched", () => {
    useCartStore.getState().addItem(r1, item);
    const before = useCartStore.getState();
    expect(before.addItem(r2, item)).toBe("needs_replace");
    const after = useCartStore.getState();
    expect(after.restaurant).toEqual(r1);
    expect(after.items).toEqual(before.items);
  });

  it("replaceWith empties the cart and adds the item", () => {
    const s = useCartStore.getState();
    s.addItem(r1, item);
    s.addItem(r1, item);
    s.replaceWith(r2, item);
    const { restaurant, items } = useCartStore.getState();
    expect(restaurant).toEqual(r2);
    expect(items).toHaveLength(1);
  });

  it("removeItem of the last item resets the restaurant", () => {
    useCartStore.getState().addItem(r1, item);
    useCartStore.getState().addItem(r1, item);
    const [first, second] = useCartStore.getState().items;
    useCartStore.getState().removeItem(first!.key);
    expect(useCartStore.getState().restaurant).toEqual(r1);
    useCartStore.getState().removeItem(second!.key);
    expect(useCartStore.getState().restaurant).toBeNull();
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("computes subtotal and total", () => {
    const s = useCartStore.getState();
    s.addItem(r1, item);
    expect(selectSubtotalCents(useCartStore.getState())).toBe(3800);
    expect(selectTotalCents(useCartStore.getState())).toBe(4350);
    s.addItem(r1, { ...item, productId: 11, priceCents: 2500, quantity: 1 });
    expect(selectTotalCents(useCartStore.getState())).toBe(6850);
  });

  it("totals 0 when the cart is empty", () => {
    expect(selectTotalCents({ restaurant: r1, items: [] })).toBe(0);
  });

  it("survives rehydration from localStorage", async () => {
    useCartStore.getState().addItem(r1, item);
    const snapshot = useCartStore.getState().items;
    const stored = localStorage.getItem("shiba-cart")!;
    useCartStore.setState({ restaurant: null, items: [] });
    localStorage.setItem("shiba-cart", stored);
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().restaurant).toEqual(r1);
    expect(useCartStore.getState().items).toEqual(snapshot);
  });
});
