import { productSizesForCategory, type ProductSize } from "./productSizing.ts";
import type { Category, Product, ProductFilters } from "../types/product.ts";

export interface ParsedSearchIntent {
  cleanQuery: string;
  categorySlug?: string;
  categoryLabel?: string;
  maxPrice?: number;
  minPrice?: number;
  inStockOnly?: boolean;
  colorTokens: string[];
  tags: string[];
}

const STOP_WORDS = new Set([
  "show",
  "me",
  "find",
  "for",
  "with",
  "that",
  "the",
  "a",
  "an",
  "in",
  "of",
  "and",
  "or",
  "clothes",
  "clothing",
  "wear",
  "style",
  "styles",
  "evening",
  "events",
  "event",
  "party",
  "casual",
  "elegant",
  "nice",
  "dark-coloured",
  "dark-colored",
  "coloured",
  "colored",
]);

const COLOR_MAP: Record<string, string[]> = {
  black: ["black", "noir", "midnight", "ebony"],
  dark: ["black", "midnight", "maroon", "navy", "dark"],
  red: ["red", "scarlet", "ruby", "crimson", "maroon", "coral"],
  green: ["green", "emerald", "sage", "palm"],
  blue: ["blue", "azure", "navy"],
  pink: ["pink", "blush", "rose", "lavender", "mauve"],
  white: ["white", "ivory", "cream"],
};

const CATEGORY_HINTS: Array<{ pattern: RegExp; matchNames: string[]; fallbackSlug: string; label: string }> = [
  { pattern: /\b(dress(?:es)?|gown|maxi|mini)\b/i, matchNames: ["dress"], fallbackSlug: "dress", label: "Dress" },
  { pattern: /\bsarees?\b/i, matchNames: ["saree"], fallbackSlug: "saree", label: "Saree" },
  { pattern: /\bskirts?\b/i, matchNames: ["skirt"], fallbackSlug: "skirts", label: "Skirts" },
  { pattern: /\b(tops?|camisoles?|cami)\b/i, matchNames: ["top"], fallbackSlug: "tops", label: "Tops" },
  { pattern: /\b(t[\s-]?shirts?|tees?)\b/i, matchNames: ["t-shirt", "tshirt"], fallbackSlug: "t-shirts", label: "T-Shirts" },
  { pattern: /\b(shoes?|sneakers?|footwears?|boots?)\b/i, matchNames: ["foot"], fallbackSlug: "electronics", label: "Foot Wears" },
  { pattern: /\b(inner[\s-]?wears?|lingerie)\b/i, matchNames: ["inner"], fallbackSlug: "dresses", label: "Inner Wears" },
];

export function parseSearchIntent(raw: string, categories: Category[] = []): ParsedSearchIntent {
  let working = raw.trim();
  const tags: string[] = [];

  let maxPrice: number | undefined;
  let minPrice: number | undefined;

  const underMatch = working.match(/\b(?:under|below|less than|max)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i);
  if (underMatch) {
    const val = Number(underMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) {
      maxPrice = val;
      tags.push(`Under ₹${val.toLocaleString("en-IN")}`);
    }
    working = working.replace(underMatch[0], " ");
  }

  const aboveMatch = working.match(/\b(?:above|over|min|from)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i);
  if (aboveMatch) {
    const val = Number(aboveMatch[1].replace(/,/g, ""));
    if (Number.isFinite(val) && val > 0) {
      minPrice = val;
      tags.push(`From ₹${val.toLocaleString("en-IN")}`);
    }
    working = working.replace(aboveMatch[0], " ");
  }

  let inStockOnly = false;
  if (/\bin[\s-]?stock\b/i.test(working)) {
    inStockOnly = true;
    tags.push("In stock");
    working = working.replace(/\bin[\s-]?stock\b/i, " ");
  }

  let categorySlug: string | undefined;
  let categoryLabel: string | undefined;
  for (const hint of CATEGORY_HINTS) {
    if (hint.pattern.test(working)) {
      const matchedCat = categories.find((cat) =>
        hint.matchNames.some((token) => `${cat.name} ${cat.slug}`.toLowerCase().includes(token)),
      );
      if (matchedCat) {
        categorySlug = matchedCat.slug;
        categoryLabel = matchedCat.name;
      } else {
        categorySlug = hint.fallbackSlug;
        categoryLabel = hint.label;
      }
      tags.push(categoryLabel);
      break;
    }
  }

  const colorTokens: string[] = [];
  for (const [key, synonyms] of Object.entries(COLOR_MAP)) {
    if (new RegExp(`\\b${key}\\b`, "i").test(working)) {
      colorTokens.push(...synonyms);
      tags.push(key[0].toUpperCase() + key.slice(1));
    }
  }

  const residualWords = working
    .toLowerCase()
    .replace(/[₹,?!.]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));

  const cleanQuery = residualWords.join(" ").trim();

  return {
    cleanQuery,
    categorySlug,
    categoryLabel,
    maxPrice,
    minPrice,
    inStockOnly,
    colorTokens: Array.from(new Set(colorTokens)),
    tags: Array.from(new Set(tags)),
  };
}

export function intentToShopFilters(intent: ParsedSearchIntent): ProductFilters {
  return {
    page: 1,
    sort: "newest",
    category: intent.categorySlug,
    q: intent.colorTokens.length > 0 ? intent.colorTokens[0] : intent.cleanQuery || undefined,
    min_price: intent.minPrice,
    max_price: intent.maxPrice,
  };
}

export function matchesProductAttributes(
  product: Product,
  options: { inStockOnly?: boolean; color?: string; size?: string; intent?: ParsedSearchIntent },
): boolean {
  if (options.inStockOnly && product.stock <= 0) return false;
  if (options.size) {
    if (product.stock <= 0) return false;
    const availableSizes = productSizesForCategory(
      product.category.slug,
      product.category.name,
      product.name,
    );
    const normalizedSize = options.size.trim().toUpperCase() as ProductSize;
    if (!availableSizes.includes(normalizedSize)) return false;
  }
  const hay = `${product.name} ${product.description ?? ""} ${product.category.name}`.toLowerCase();

  if (options.color) {
    const tokens = COLOR_MAP[options.color.toLowerCase()] ?? [options.color.toLowerCase()];
    if (!tokens.some((t) => hay.includes(t))) return false;
  }

  if (options.intent) {
    const priceNum = Number(product.price);
    if (options.intent.maxPrice != null && priceNum > options.intent.maxPrice) return false;
    if (options.intent.minPrice != null && priceNum < options.intent.minPrice) return false;
    if (options.intent.inStockOnly && product.stock <= 0) return false;
    if (
      options.intent.categoryLabel &&
      !product.category.name.toLowerCase().includes(options.intent.categoryLabel.toLowerCase().slice(0, 4))
    ) {
      return false;
    }
    if (
      options.intent.colorTokens.length > 0 &&
      !options.intent.colorTokens.some((tok) => hay.includes(tok))
    ) {
      return false;
    }
  }

  return true;
}
