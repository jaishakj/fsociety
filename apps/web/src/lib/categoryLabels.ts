import type { Category } from "../types/product.ts";

const DISPLAY_NAME_BY_TOKEN: Record<string, string> = {
  dress: "Dresses",
  dresses: "Dresses",
  saree: "Sarees",
  sarees: "Sarees",
  "foot wears": "Footwear",
  "foot wear": "Footwear",
  footwear: "Footwear",
  "inner wears": "Innerwear",
  "inner wear": "Innerwear",
  innerwear: "Innerwear",
  skirts: "Skirts",
  skirt: "Skirts",
  "t-shirts": "T-Shirts",
  tshirts: "T-Shirts",
  tops: "Tops",
  top: "Tops",
};

const ALIAS_SLUG_MAP: Record<string, string> = {
  footwear: "electronics",
  "foot-wears": "electronics",
  innerwear: "dresses",
  "inner-wears": "dresses",
  sarees: "saree",
};

export function formatCategoryLabel(name: string): string {
  const key = name.trim().toLowerCase().replace(/\s+/g, " ");
  return DISPLAY_NAME_BY_TOKEN[key] ?? name;
}

export function resolveCategorySlugAlias(
  rawCategory: string | undefined,
  categories: Category[] = [],
): string | undefined {
  if (!rawCategory) return undefined;
  const trimmed = rawCategory.trim();
  if (!trimmed) return undefined;
  const lower = trimmed.toLowerCase();

  // Direct slug match first so existing URLs (/shop?category=dress, /shop?category=dresses) stay untouched
  if (categories.some((c) => c.slug.toLowerCase() === lower)) {
    return categories.find((c) => c.slug.toLowerCase() === lower)!.slug;
  }

  // Friendly display-name aliases (e.g. /shop?category=footwear -> electronics)
  const matchedByLabel = categories.find(
    (c) => formatCategoryLabel(c.name).toLowerCase() === lower || c.name.toLowerCase() === lower,
  );
  if (matchedByLabel) return matchedByLabel.slug;

  return ALIAS_SLUG_MAP[lower] ?? trimmed;
}
