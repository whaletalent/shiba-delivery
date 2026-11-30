import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Address } from "@shiba/shared";

type AddressState = {
  address: Address | null;
  setAddress: (address: Address) => void;
};

export const useAddressStore = create<AddressState>()(
  persist(
    (set) => ({
      address: null,
      setAddress: (address) => set({ address }),
    }),
    { name: "shiba-address", partialize: ({ address }) => ({ address }) },
  ),
);
