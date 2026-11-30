import { beforeEach, describe, expect, it } from "vitest";
import { useMyOrdersStore } from "./my-orders";

const order = (n: number) => ({
  publicId: `order-${n}`,
  restaurantName: "Shiba Sushi",
  createdAt: new Date(2026, 0, 1, 0, n).toISOString(),
});

beforeEach(() => {
  localStorage.clear();
  useMyOrdersStore.setState({ orders: [] });
});

describe("my-orders store", () => {
  it("keeps the 20 newest first", () => {
    for (let i = 0; i < 25; i++) useMyOrdersStore.getState().add(order(i));
    const { orders } = useMyOrdersStore.getState();
    expect(orders).toHaveLength(20);
    expect(orders[0]?.publicId).toBe("order-24");
    expect(orders[19]?.publicId).toBe("order-5");
  });

  it("ignores a publicId already present", () => {
    useMyOrdersStore.getState().add(order(1));
    useMyOrdersStore.getState().add(order(1));
    expect(useMyOrdersStore.getState().orders).toHaveLength(1);
  });

  it("survives rehydration", async () => {
    useMyOrdersStore.getState().add(order(1));
    const stored = localStorage.getItem("shiba-orders")!;
    useMyOrdersStore.setState({ orders: [] });
    localStorage.setItem("shiba-orders", stored);
    await useMyOrdersStore.persist.rehydrate();
    expect(useMyOrdersStore.getState().orders).toHaveLength(1);
  });
});
