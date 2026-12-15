import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { ShippingProfile } from "@/auth/shippingProfile";

export interface SavedAddress extends ShippingProfile {
  id: string;
  label: string;
  isDefault: boolean;
}

interface AddressBookState {
  addresses: SavedAddress[];
  upsertAddress: (address: Omit<SavedAddress, "id"> & { id?: string }) => SavedAddress;
  removeAddress: (id: string) => void;
  setDefault: (id: string) => void;
  reorder: (addresses: SavedAddress[]) => void;
  clear: () => void;
}

export const useAddressBookStore = create<AddressBookState>()(
  persist(
    (set) => ({
      addresses: [],
      upsertAddress: (input) => {
        const id = input.id ?? `addr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const entry: SavedAddress = { ...input, id };
        set((state) => {
          const exists = state.addresses.some((a) => a.id === id);
          let next = exists
            ? state.addresses.map((a) => (a.id === id ? entry : a))
            : [...state.addresses, entry];
          if (entry.isDefault || next.length === 1) {
            next = next.map((a) => ({ ...a, isDefault: a.id === id }));
          }
          return { addresses: next };
        });
        return entry;
      },
      removeAddress: (id) =>
        set((state) => {
          const filtered = state.addresses.filter((a) => a.id !== id);
          if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
            filtered[0] = { ...filtered[0], isDefault: true };
          }
          return { addresses: filtered };
        }),
      setDefault: (id) =>
        set((state) => ({
          addresses: state.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
        })),
      reorder: (addresses) => set({ addresses }),
      clear: () => set({ addresses: [] }),
    }),
    { name: "fsociety-address-book" },
  ),
);
