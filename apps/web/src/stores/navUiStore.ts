import { create } from "zustand";

export interface ProductActionBarState {
  productId: string;
  priceLabel: string;
  outOfStock: boolean;
  added: boolean;
  requiresSize: boolean;
  selectedSize: string | null;
  onAdd: () => void;
}

interface NavUiStore {
  productBar: ProductActionBarState | null;
  setProductBar: (state: ProductActionBarState | null) => void;
}

export const useNavUiStore = create<NavUiStore>((set) => ({
  productBar: null,
  setProductBar: (productBar) => set({ productBar }),
}));
