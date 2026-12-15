import type { StyleProfile } from "@/stores/preferencesStore";
import type { WishlistItem } from "@/stores/wishlistStore";
import type { Product } from "@/types/product";

export interface RecommendationSignals {
  recentProducts: Array<{ id: string; categorySlug: string; name: string; price: string }>;
  wishlistItems: WishlistItem[];
  styleProfile: StyleProfile;
}

/**
 * Deterministic rule-based recommendation score:
 *   Score = w1*C + w2*S + w3*P + w4*R
 * where C = category relevance, S = style/keyword similarity, P = price range
 * compatibility, and R = user's expressed profile preference.
 */
export function scoreProductRecommendation(product: Product, signals: RecommendationSignals): number {
  const hay = `${product.name} ${product.description ?? ""}`.toLowerCase();
  const price = Number(product.price);

  // w1 * C: category relevance from viewed + saved items (0..35)
  const categoryHits =
    signals.recentProducts.filter((r) => r.categorySlug === product.category.slug).length * 8 +
    signals.wishlistItems.filter((w) => w.categorySlug === product.category.slug).length * 11;
  const C = Math.min(35, categoryHits);

  // w2 * S: style & colour token overlap against saved/viewed titles (0..25)
  const signalWords = new Set(
    [...signals.recentProducts.map((r) => r.name), ...signals.wishlistItems.map((w) => w.name)]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length >= 4 && !["dress", "skirt", "saree", "print"].includes(w)),
  );
  let wordMatches = 0;
  for (const w of signalWords) {
    if (hay.includes(w)) wordMatches += 1;
  }
  const S = Math.min(25, wordMatches * 8);

  // w3 * P: price-range compatibility against user budget or median viewed price (0..20)
  let P = 8;
  const budget = signals.styleProfile.maxBudget;
  if (budget != null && budget > 0) {
    P = price <= budget ? 20 : Math.max(0, 20 - Math.round((price - budget) / 250));
  } else if (signals.recentProducts.length > 0) {
    const avg =
      signals.recentProducts.reduce((acc, item) => acc + Number(item.price || 0), 0) /
      signals.recentProducts.length;
    if (avg > 0) {
      const diffRatio = Math.abs(price - avg) / avg;
      P = Math.max(0, Math.round(20 * (1 - Math.min(1, diffRatio))));
    }
  }

  // w4 * R: explicit style profile preferences (0..25)
  let R = 0;
  if (signals.styleProfile.categories.includes(product.category.slug)) R += 14;
  if (signals.styleProfile.colors.some((color) => hay.includes(color.toLowerCase()))) R += 8;
  if (signals.styleProfile.fit === "relaxed" && /\b(tiered|flow|maxi|relaxed|patchwork)\b/.test(hay)) R += 5;
  if (signals.styleProfile.fit === "tailored" && /\b(smocked|ruched|mini|camisole|silk)\b/.test(hay)) R += 5;

  const inStockBonus = product.stock > 0 ? 4 : -15;
  return C + S + P + R + inStockBonus;
}

export function rankPersonalizedProducts(
  catalog: Product[],
  signals: RecommendationSignals,
  excludeIds: Set<string> = new Set(),
  limit = 4,
): Product[] {
  const hasAnySignal =
    signals.recentProducts.length > 0 ||
    signals.wishlistItems.length > 0 ||
    signals.styleProfile.categories.length > 0 ||
    signals.styleProfile.colors.length > 0 ||
    signals.styleProfile.maxBudget != null;

  if (!hasAnySignal || catalog.length === 0) return [];

  return catalog
    .filter((product) => !excludeIds.has(product.id) && product.stock > 0)
    .map((product) => ({ product, score: scoreProductRecommendation(product, signals) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.product);
}

export function pickCompleteTheLook(
  current: Product,
  catalog: Product[],
  limit = 3,
): Product[] {
  if (catalog.length === 0) return [];
  const currentCat = current.category.slug;
  // Prefer cross-category complementary styling pieces that are in stock.
  const crossCategory = catalog.filter(
    (item) => item.id !== current.id && item.category.slug !== currentCat && item.stock > 0,
  );
  if (crossCategory.length >= limit) return crossCategory.slice(0, limit);
  const fallback = catalog.filter((item) => item.id !== current.id && item.stock > 0);
  return [...crossCategory, ...fallback.filter((f) => !crossCategory.includes(f))].slice(0, limit);
}
