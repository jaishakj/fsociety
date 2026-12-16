import type { Product, ProductListResponse } from "@/types/product";

export const MIN_STOREFRONT_PRICE_INR = 99;

export function isValidStorefrontProduct(product: Pick<Product, "price"> | null | undefined): boolean {
  if (!product) return false;
  const price = Number(product.price);
  return Number.isFinite(price) && price >= MIN_STOREFRONT_PRICE_INR;
}

export function filterStorefrontProductList(data: ProductListResponse): ProductListResponse {
  const validItems = data.items.filter(isValidStorefrontProduct);
  const removed = data.items.length - validItems.length;
  if (removed === 0) return data;
  return {
    ...data,
    items: validItems,
    total: Math.max(validItems.length, data.total - removed),
  };
}
