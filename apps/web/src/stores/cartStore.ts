import { create } from "zustand";
import { persist } from "zustand/middleware";

import { PROMO_MIN_SUBTOTAL_INR, validatePromoLocally } from "@/lib/pricing";
import {
  productSizesForCategory,
  productUsesApparelSizes,
  type ProductSize,
} from "@/lib/productSizing";
import type { Category, Product } from "@/types/product";

export interface CartItem {
  id: string;
  productId: string;
  slug?: string;
  name: string;
  price: string;
  currency: string;
  image: string | null;
  quantity: number;
  categorySlug: string;
  categoryName: string;
  size: ProductSize | null;
}

type AddableProduct = Pick<Product, "id" | "name" | "price" | "currency" | "images"> & {
  slug?: string;
  category: Pick<Category, "slug" | "name">;
};

type PendingSizeSelection =
  | { kind: "add"; product: AddableProduct; quantity: number }
  | { kind: "update"; cartItemId: string; productName: string; categorySlug: string; categoryName: string };

interface CartState {
  items: CartItem[];
  savedForLater: CartItem[];
  promoCode: string | null;
  promoRemovedNotice: string | null;
  isOpen: boolean;
  pendingSizeSelection: PendingSizeSelection | null;
  addItem: (product: AddableProduct, quantity?: number, size?: ProductSize | null) => boolean;
  requestCartItemSize: (id: string) => void;
  choosePendingSize: (size: ProductSize) => void;
  closeSizePrompt: () => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  saveForLater: (id: string) => void;
  moveToBag: (id: string) => void;
  removeSavedForLater: (id: string) => void;
  setPromoCode: (code: string | null) => void;
  clearPromoNotice: () => void;
  clearCart: () => void;
  open: () => void;
  close: () => void;
  toggle: () => void;
  totalCount: () => number;
  totalPrice: () => number;
}

function subtotalOf(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
}

function reconcilePromo(items: CartItem[], currentPromo: string | null) {
  if (!currentPromo) return { promoCode: null, promoRemovedNotice: null };
  const subtotal = subtotalOf(items);
  if (subtotal >= PROMO_MIN_SUBTOTAL_INR) {
    return { promoCode: currentPromo, promoRemovedNotice: null };
  }
  return {
    promoCode: null,
    promoRemovedNotice:
      items.length > 0
        ? `${currentPromo} was removed because your subtotal dropped below ₹${PROMO_MIN_SUBTOTAL_INR}.`
        : null,
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      savedForLater: [],
      promoCode: null,
      promoRemovedNotice: null,
      isOpen: false,
      pendingSizeSelection: null,

      addItem: (product, quantity = 1, requestedSize = null) => {
        const availableSizes = productSizesForCategory(
          product.category.slug,
          product.category.name,
          product.name,
        );
        const size = requestedSize && availableSizes.includes(requestedSize) ? requestedSize : null;

        if (availableSizes.length > 0 && !size) {
          set({ pendingSizeSelection: { kind: "add", product, quantity } });
          return false;
        }

        const productId = product.id;
        const lineId = size ? `${productId}:${size}` : productId;

        set((state) => {
          const existing = state.items.find((item) => item.id === lineId);

          if (existing) {
            return {
              items: state.items.map((item) =>
                item.id === lineId ? { ...item, quantity: item.quantity + quantity } : item,
              ),
              isOpen: true,
            };
          }

          return {
            items: [
              ...state.items,
              {
                id: lineId,
                productId,
                slug: product.slug,
                name: product.name,
                price: product.price,
                currency: product.currency,
                image: product.images[0]?.url ?? null,
                quantity,
                categorySlug: product.category.slug,
                categoryName: product.category.name,
                size,
              },
            ],
            isOpen: true,
          };
        });
        return true;
      },

      requestCartItemSize: (id) => {
        const item = get().items.find((cartItem) => cartItem.id === id);
        if (!item || !productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) || item.size) return;
        set({
          pendingSizeSelection: {
            kind: "update",
            cartItemId: item.id,
            productName: item.name,
            categorySlug: item.categorySlug,
            categoryName: item.categoryName,
          },
        });
      },

      choosePendingSize: (size) => {
        const pending = get().pendingSizeSelection;
        if (!pending) return;

        if (pending.kind === "add") {
          const product = pending.product;
          const lineId = `${product.id}:${size}`;
          set((state) => {
            const existing = state.items.find((item) => item.id === lineId);

            if (existing) {
              return {
                items: state.items.map((item) =>
                  item.id === lineId ? { ...item, quantity: item.quantity + pending.quantity } : item,
                ),
                pendingSizeSelection: null,
                isOpen: true,
              };
            }

            return {
              items: [
                ...state.items,
                {
                  id: lineId,
                  productId: product.id,
                  slug: product.slug,
                  name: product.name,
                  price: product.price,
                  currency: product.currency,
                  image: product.images[0]?.url ?? null,
                  quantity: pending.quantity,
                  categorySlug: product.category.slug,
                  categoryName: product.category.name,
                  size,
                },
              ],
              pendingSizeSelection: null,
              isOpen: true,
            };
          });
          return;
        }

        set((state) => {
          const selectedItem = state.items.find((item) => item.id === pending.cartItemId);
          if (!selectedItem) return { pendingSizeSelection: null };

          const lineId = `${selectedItem.productId}:${size}`;
          const existing = state.items.find((item) => item.id === lineId && item.id !== selectedItem.id);
          if (existing) {
            return {
              items: state.items
                .filter((item) => item.id !== selectedItem.id)
                .map((item) => item.id === lineId ? { ...item, quantity: item.quantity + selectedItem.quantity } : item),
              pendingSizeSelection: null,
            };
          }

          return {
            items: state.items.map((item) =>
              item.id === selectedItem.id ? { ...item, id: lineId, size } : item,
            ),
            pendingSizeSelection: null,
          };
        });
      },

      closeSizePrompt: () => set({ pendingSizeSelection: null }),

      removeItem: (id) =>
        set((state) => {
          const items = state.items.filter((item) => item.id !== id);
          return { items, ...reconcilePromo(items, state.promoCode) };
        }),

      updateQuantity: (id, quantity) =>
        set((state) => {
          const items = state.items
            .map((item) => (item.id === id ? { ...item, quantity } : item))
            .filter((item) => item.quantity > 0);
          return { items, ...reconcilePromo(items, state.promoCode) };
        }),

      saveForLater: (id) =>
        set((state) => {
          const target = state.items.find((item) => item.id === id);
          if (!target) return state;
          const alreadySaved = state.savedForLater.some((item) => item.id === target.id);
          const items = state.items.filter((item) => item.id !== id);
          return {
            items,
            savedForLater: alreadySaved ? state.savedForLater : [target, ...state.savedForLater],
            ...reconcilePromo(items, state.promoCode),
          };
        }),

      moveToBag: (id) =>
        set((state) => {
          const target = state.savedForLater.find((item) => item.id === id);
          if (!target) return state;
          const existing = state.items.find((item) => item.id === target.id);
          return {
            savedForLater: state.savedForLater.filter((item) => item.id !== id),
            items: existing
              ? state.items.map((item) =>
                  item.id === target.id ? { ...item, quantity: item.quantity + target.quantity } : item,
                )
              : [...state.items, target],
          };
        }),

      removeSavedForLater: (id) =>
        set((state) => ({
          savedForLater: state.savedForLater.filter((item) => item.id !== id),
        })),

      setPromoCode: (code) =>
        set((state) => {
          if (!code) return { promoCode: null, promoRemovedNotice: null };
          const check = validatePromoLocally(code, subtotalOf(state.items));
          if (!check.valid) return { promoCode: null };
          return { promoCode: check.code, promoRemovedNotice: null };
        }),

      clearPromoNotice: () => set({ promoRemovedNotice: null }),

      clearCart: () => set({ items: [], promoCode: null, promoRemovedNotice: null }),

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((state) => ({ isOpen: !state.isOpen })),

      totalCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: () => get().items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
    }),
    {
      name: "fsociety-cart",
      partialize: (state) => ({
        items: state.items,
        savedForLater: state.savedForLater,
        promoCode: state.promoCode,
      }),
      version: 2,
      migrate: (persistedState) => {
        const oldState = (persistedState ?? {}) as {
          items?: Array<Partial<CartItem> & { id: string; name: string }>;
          savedForLater?: CartItem[];
        };
        const items = Array.isArray(oldState.items) ? oldState.items : [];
        const savedForLater = Array.isArray(oldState.savedForLater) ? oldState.savedForLater : [];

        return {
          items: items.map((item) => ({
            ...item,
            productId: item.productId ?? item.id,
            categorySlug: item.categorySlug ?? "unknown",
            categoryName: item.categoryName ?? "",
            size: item.size ?? null,
          })),
          savedForLater,
        } as CartState;
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const validItems = state.items.filter((item) => Number(item.price) >= 99);
        const validSaved = state.savedForLater.filter((item) => Number(item.price) >= 99);
        if (validItems.length !== state.items.length) state.items = validItems;
        if (validSaved.length !== state.savedForLater.length) state.savedForLater = validSaved;
      },
    },
  ),
);
