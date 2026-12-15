export const APPAREL_SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const DRESS_SIZES = ["XS", ...APPAREL_SIZES] as const;
export const FOOTWEAR_SIZES = ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9"] as const;

export type ProductSize =
  | (typeof DRESS_SIZES)[number]
  | (typeof FOOTWEAR_SIZES)[number];

export type GarmentAnatomyKind =
  | "dress"
  | "tops"
  | "tshirt"
  | "skirts"
  | "saree"
  | "innerwear"
  | "footwear";

const FOOTWEAR_CATEGORY_PATTERN =
  /\b(foot\s*wears?|shoes?|sneakers?|trainers?|boots?|sandals?|slippers?|heels?|flats?|electronics)\b/;
const INNERWEAR_CATEGORY_PATTERN = /\b(inner\s*wears?|underwear|lingerie|intimates?|bras?|briefs?)\b/;
const SAREE_CATEGORY_PATTERN = /\bsarees?\b/;
const SKIRT_CATEGORY_PATTERN = /\bskirts?\b/;
const TSHIRT_CATEGORY_PATTERN = /\b(t\s*shirts?|tees?)\b/;
const TOP_CATEGORY_PATTERN = /\b(tops?|camisoles?|camis?|blouses?)\b/;
const DRESS_CATEGORY_PATTERN = /\bdress(?:es)?\b/;

function cleanText(value?: string | null) {
  return (value ?? "").replace(/[-_]+/g, " ").toLowerCase().trim();
}

export function resolveCategoryKind(
  categorySlug?: string | null,
  categoryName?: string | null,
  productName?: string | null,
): GarmentAnatomyKind {
  // Prefer categoryName first because legacy category slugs (e.g. Inner Wears -> "dresses",
  // Foot Wears -> "electronics") do not always match the display taxonomy.
  const nameFirst = `${cleanText(categoryName)} ${cleanText(categorySlug)} ${cleanText(productName)}`;
  const primary = cleanText(categoryName) || cleanText(categorySlug);

  if (INNERWEAR_CATEGORY_PATTERN.test(primary) || INNERWEAR_CATEGORY_PATTERN.test(nameFirst)) {
    return "innerwear";
  }
  if (FOOTWEAR_CATEGORY_PATTERN.test(primary) || /\b(sneakers?|shoes?|boots?|sandals?|heels?)\b/.test(nameFirst)) {
    return "footwear";
  }
  if (SAREE_CATEGORY_PATTERN.test(primary) || SAREE_CATEGORY_PATTERN.test(nameFirst)) {
    return "saree";
  }
  if (SKIRT_CATEGORY_PATTERN.test(primary) || SKIRT_CATEGORY_PATTERN.test(nameFirst)) {
    return "skirts";
  }
  if (TSHIRT_CATEGORY_PATTERN.test(primary) || TSHIRT_CATEGORY_PATTERN.test(nameFirst)) {
    return "tshirt";
  }
  if (TOP_CATEGORY_PATTERN.test(primary) || TOP_CATEGORY_PATTERN.test(nameFirst)) {
    return "tops";
  }
  if (DRESS_CATEGORY_PATTERN.test(primary) || DRESS_CATEGORY_PATTERN.test(nameFirst)) {
    return "dress";
  }
  return "dress";
}

export function productUsesApparelSizes(
  categorySlug?: string | null,
  categoryName?: string | null,
  productName?: string | null,
) {
  return productSizesForCategory(categorySlug, categoryName, productName).length > 0;
}

export function productSizesForCategory(
  categorySlug?: string | null,
  categoryName?: string | null,
  productName?: string | null,
): readonly ProductSize[] {
  const kind = resolveCategoryKind(categorySlug, categoryName, productName);
  if (kind === "saree") return [];
  if (kind === "footwear") return FOOTWEAR_SIZES;
  if (kind === "dress" || kind === "tops" || kind === "innerwear") return DRESS_SIZES;
  return APPAREL_SIZES;
}
