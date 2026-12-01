import { beforeEach, describe, expect, it } from "vitest";
import type { Address } from "@shiba/shared";
import { useAddressStore } from "./address";

const address: Address = {
  state: "SP",
  city: "São Paulo",
  neighborhood: "Centro",
  street: "Rua A",
  number: "10",
  cep: "01000-000",
};

beforeEach(() => {
  localStorage.clear();
  useAddressStore.setState({ address: null });
});

describe("address store", () => {
  it("stores and rehydrates the address", async () => {
    useAddressStore.getState().setAddress(address);
    const stored = localStorage.getItem("shiba-address")!;
    useAddressStore.setState({ address: null });
    localStorage.setItem("shiba-address", stored);
    await useAddressStore.persist.rehydrate();
    expect(useAddressStore.getState().address).toEqual(address);
  });
});
