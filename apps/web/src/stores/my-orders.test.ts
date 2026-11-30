import { beforeEach, describe, expect, it } from "vitest";
import { useMyOrdersStore } from "./my-orders";

const HOUR = 60 * 60 * 1000;
// Recent orders: n minutes after a point one hour ago.
const order = (n: number, createdAt = Date.now() - HOUR + n * 60_000) => ({
  publicId: `order-${n}`,
  restaurantName: "Shiba Sushi",
  createdAt: new Date(createdAt).toISOString(),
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

  it("drops orders older than 48 h on rehydration", async () => {
    localStorage.setItem(
      "shiba-orders",
      JSON.stringify({
        state: {
          orders: [order(1), order(2, Date.now() - 49 * HOUR)],
        },
        version: 0,
      }),
    );
    await useMyOrdersStore.persist.rehydrate();
    expect(useMyOrdersStore.getState().orders.map((o) => o.publicId)).toEqual([
      "order-1",
    ]);
  });

  it("drops expired orders when adding a new one", () => {
    useMyOrdersStore.setState({
      orders: [order(1, Date.now() - 49 * HOUR)],
    });
    useMyOrdersStore.getState().add(order(2));
    expect(useMyOrdersStore.getState().orders.map((o) => o.publicId)).toEqual([
      "order-2",
    ]);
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
