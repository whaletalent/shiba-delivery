import { describe, expect, it } from "vitest";
import {
  ERROR_CODES,
  nextStatus,
  orderInputSchema,
  reviewInputSchema,
  toCityKey,
} from "./index";

describe("nextStatus", () => {
  it("advances", () => {
    expect(nextStatus("received")).toBe("preparing");
    expect(nextStatus("out_for_delivery")).toBe("delivered");
    expect(nextStatus("delivered")).toBeNull();
  });
});

describe("toCityKey", () => {
  it("normalizes", () => {
    expect(toCityKey("  São   Paulo ")).toBe("sao paulo");
    expect(toCityKey("SAO PAULO")).toBe("sao paulo");
    expect(toCityKey("Rio de Janeiro")).toBe("rio de janeiro");
  });
});

const ok = {
  restaurantId: 1,
  customerName: "Ana Souza",
  phone: "(11) 98765-4321",
  address: {
    state: "SP",
    city: "São Paulo",
    neighborhood: "Brás",
    street: "Rua A",
    number: "10",
    cep: "01000-000",
  },
  items: [{ productId: 3, quantity: 2, comment: "sem cebola" }],
};

describe("schemas", () => {
  it("validates orders", () => {
    expect(orderInputSchema.parse(ok).phone).toBe("11987654321");
    expect(orderInputSchema.safeParse({ ...ok, items: [] }).success).toBe(
      false,
    );
    expect(
      orderInputSchema.safeParse({
        ...ok,
        items: [{ productId: 3, quantity: 31 }],
      }).success,
    ).toBe(false);
    expect(orderInputSchema.safeParse({ ...ok, phone: "123" }).success).toBe(
      false,
    );
    expect(
      orderInputSchema.safeParse({
        ...ok,
        address: { ...ok.address, cep: "0100" },
      }).success,
    ).toBe(false);
  });
  it("validates reviews", () => {
    expect(reviewInputSchema.safeParse({ rating: 0 }).success).toBe(false);
    expect(
      reviewInputSchema.safeParse({ rating: 5, comment: "ótimo" }).success,
    ).toBe(true);
  });
  it("exposes error codes", () => {
    expect(ERROR_CODES).toHaveLength(8);
  });
});
