import {
  resolveCategoryKind,
  type GarmentAnatomyKind,
  type ProductSize,
} from "./productSizing.ts";
import type { Product } from "@/types/product";

export type AnatomyZoneId =
  | "bust"
  | "underbust"
  | "chest"
  | "shoulder"
  | "sleeve"
  | "waist"
  | "hip"
  | "length"
  | "drape"
  | "blouse"
  | "footLength"
  | "footWidth";

export interface MeasurementColumn {
  zone: AnatomyZoneId;
  label: string;
  helper: string;
}

export interface SizeMeasurementRow {
  size: ProductSize | "Free Size";
  /** Values stored in centimetres (or metres note handled for saree), converted cleanly to inches in UI. */
  values: Partial<Record<AnatomyZoneId, [number, number] | number>>;
  stockHint: "In stock" | "Low stock" | "Out of stock";
}

export interface ProductSizeProfile {
  kind: GarmentAnatomyKind;
  silhouetteLabel: string;
  fitType: string;
  fabricStretch: string;
  modelReference: string;
  sizeNote: string;
  columns: MeasurementColumn[];
  rows: SizeMeasurementRow[];
  isLengthInMeters?: boolean;
}

export interface UserBodyMeasurements {
  bustCm?: number;
  waistCm?: number;
  hipCm?: number;
  heightCm?: number;
  footCm?: number;
}

export function cmToInches(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10;
}

export function formatMeasurement(
  value: [number, number] | number | undefined,
  unit: "cm" | "in",
  isMeters = false,
): string {
  if (value == null) return "—";
  if (isMeters && typeof value === "number" && value <= 10) {
    return `${value.toFixed(2)} m`;
  }
  if (Array.isArray(value)) {
    const [min, max] = value;
    if (unit === "in") return `${cmToInches(min)}–${cmToInches(max)}"`;
    return `${min}–${max} cm`;
  }
  return unit === "in" ? `${cmToInches(value)}"` : `${value} cm`;
}

function stockBadge(totalStock: number, index: number): "In stock" | "Low stock" | "Out of stock" {
  if (totalStock <= 0) return "Out of stock";
  if (totalStock <= 3 && index >= 3) return "Low stock";
  if (totalStock <= 2) return "Low stock";
  return "In stock";
}

function inferFabricAndFit(kind: GarmentAnatomyKind, text: string) {
  const lower = text.toLowerCase();
  const isSmockedOrRuched = /\b(smocked|ruched|ribbed|stretch|jersey|spandex|elastic)\b/.test(lower);
  const isSilkOrGeorgette = /\b(katan|silk|banarasi|zari|organza|chiffon|georgette|lace)\b/.test(lower);
  const isCottonOrLinen = /\b(cotton|linen|poplin|jersey|canvas)\b/.test(lower);
  const isMaxi = /\bmaxi\b/.test(lower);
  const isMidi = /\bmidi\b/.test(lower);
  const isMini = /\bmini\b/.test(lower);

  let fabricStretch = "Low-stretch woven";
  if (isSmockedOrRuched) fabricStretch = "Medium–High contoured stretch";
  else if (kind === "tshirt") fabricStretch = "Natural 2-way knit stretch";
  else if (kind === "innerwear") fabricStretch = "4-way soft elastane stretch";
  else if (kind === "footwear") fabricStretch = "Structured canvas & cushioned sole";
  else if (isSilkOrGeorgette) fabricStretch = "Non-stretch handloom / sheer drape";
  else if (isCottonOrLinen) fabricStretch = "Breathable non-stretch weave";

  let fitType = "Regular tailored fit";
  if (kind === "saree") fitType = "Free-size 5.5m drape + 0.8m unstitched blouse";
  else if (kind === "footwear") fitType = "True-to-size high-top ankle fit";
  else if (isSmockedOrRuched) fitType = "Sculpted bodice with forgiving waist";
  else if (/\b(tiered|flow|patchwork|relaxed|oversized)\b/.test(lower)) fitType = "Relaxed A-line flow";
  else if (kind === "tops") fitType = "Close-skimming cropped/hip fit";

  const lengthTag = isMaxi ? "Maxi" : isMidi ? "Midi" : isMini ? "Mini" : "Standard";
  return { fabricStretch, fitType, lengthTag };
}

export function buildProductSizeProfile(product: Pick<Product, "name" | "description" | "stock" | "category">): ProductSizeProfile {
  const kind = resolveCategoryKind(product.category?.slug, product.category?.name, product.name);
  const combined = `${product.name} ${product.description ?? ""}`;
  const { fabricStretch, fitType, lengthTag } = inferFabricAndFit(kind, combined);
  const stock = product.stock;

  if (kind === "saree") {
    return {
      kind,
      silhouetteLabel: "Handloom Saree & Blouse Set",
      fitType,
      fabricStretch,
      modelReference: "Drape shown on 173 cm (5'8\") silhouette",
      sizeNote: "One size fits all for the drape; blouse fabric is unstitched so your tailor can finish it to your exact bust & waist.",
      isLengthInMeters: true,
      columns: [
        { zone: "drape", label: "Saree Drape", helper: "Total pleat & pallu length" },
        { zone: "blouse", label: "Blouse Piece", helper: "Included unstitched length" },
        { zone: "bust", label: "Tailor Bust Ref", helper: "Suggested finished range" },
      ],
      rows: [
        {
          size: "Free Size",
          values: { drape: 5.5, blouse: 0.8, bust: [78, 108] },
          stockHint: stock > 0 ? (stock <= 3 ? "Low stock" : "In stock") : "Out of stock",
        },
      ],
    };
  }

  if (kind === "footwear") {
    return {
      kind,
      silhouetteLabel: "High-Top / Footwear Sizing",
      fitType,
      fabricStretch,
      modelReference: "Measured flat from longest toe to heel wall",
      sizeNote: "Stand on paper at the end of the day to measure heel-to-toe length. Size up if between sizes for thick socks.",
      columns: [
        { zone: "footLength", label: "Foot Length", helper: "Heel to longest toe" },
        { zone: "footWidth", label: "Forefoot Width", helper: "Across ball of foot" },
      ],
      rows: [
        { size: "UK 5", values: { footLength: 23.8, footWidth: 8.8 }, stockHint: stockBadge(stock, 0) },
        { size: "UK 6", values: { footLength: 24.6, footWidth: 9.1 }, stockHint: stockBadge(stock, 1) },
        { size: "UK 7", values: { footLength: 25.4, footWidth: 9.4 }, stockHint: stockBadge(stock, 2) },
        { size: "UK 8", values: { footLength: 26.3, footWidth: 9.7 }, stockHint: stockBadge(stock, 3) },
        { size: "UK 9", values: { footLength: 27.1, footWidth: 10.0 }, stockHint: stockBadge(stock, 4) },
      ],
    };
  }

  if (kind === "skirts") {
    const baseLen = lengthTag === "Maxi" ? 96 : lengthTag === "Midi" ? 76 : 44;
    return {
      kind,
      silhouetteLabel: `${lengthTag} Skirt Proportions`,
      fitType,
      fabricStretch,
      modelReference: "Model is 172 cm (5'7.5\"), waist 66 cm, wearing S",
      sizeNote: "Measure at your natural narrowest waist and widest hip circumference.",
      columns: [
        { zone: "waist", label: "Waist", helper: "Natural high waist" },
        { zone: "hip", label: "Hip", helper: "20 cm below waist" },
        { zone: "length", label: "Length", helper: "Waistband to hem" },
      ],
      rows: [
        { size: "S", values: { waist: [66, 70], hip: [90, 94], length: baseLen }, stockHint: stockBadge(stock, 0) },
        { size: "M", values: { waist: [71, 75], hip: [95, 99], length: baseLen + 2 }, stockHint: stockBadge(stock, 1) },
        { size: "L", values: { waist: [76, 82], hip: [100, 106], length: baseLen + 3 }, stockHint: stockBadge(stock, 2) },
        { size: "XL", values: { waist: [83, 89], hip: [107, 113], length: baseLen + 4 }, stockHint: stockBadge(stock, 3) },
        { size: "XXL", values: { waist: [90, 97], hip: [114, 121], length: baseLen + 5 }, stockHint: stockBadge(stock, 4) },
      ],
    };
  }

  if (kind === "tshirt") {
    return {
      kind,
      silhouetteLabel: "Tee / Top Cut & Drape",
      fitType,
      fabricStretch,
      modelReference: "Model is 178 cm (5'10\"), chest 96 cm, wearing M",
      sizeNote: "Garment chest allows subtle breathing room. Size up once for a looser street drape.",
      columns: [
        { zone: "chest", label: "Chest", helper: "2.5 cm below armhole" },
        { zone: "shoulder", label: "Shoulder", helper: "Seam to seam" },
        { zone: "sleeve", label: "Sleeve", helper: "Shoulder seam to cuff" },
        { zone: "length", label: "Length", helper: "High shoulder to hem" },
      ],
      rows: [
        { size: "S", values: { chest: [90, 95], shoulder: 43, sleeve: 20, length: 68 }, stockHint: stockBadge(stock, 0) },
        { size: "M", values: { chest: [96, 101], shoulder: 45, sleeve: 21, length: 70 }, stockHint: stockBadge(stock, 1) },
        { size: "L", values: { chest: [102, 107], shoulder: 47, sleeve: 22, length: 72 }, stockHint: stockBadge(stock, 2) },
        { size: "XL", values: { chest: [108, 114], shoulder: 49, sleeve: 23, length: 74 }, stockHint: stockBadge(stock, 3) },
        { size: "XXL", values: { chest: [115, 122], shoulder: 51, sleeve: 24, length: 76 }, stockHint: stockBadge(stock, 4) },
      ],
    };
  }

  if (kind === "tops") {
    return {
      kind,
      silhouetteLabel: "Camisole & Top Silhouette",
      fitType,
      fabricStretch,
      modelReference: "Model is 171 cm (5'7\"), bust 84 cm, wearing XS/S",
      sizeNote: "Straps / ruched bodices offer ~3 cm adjustment; match your fullest bust measurement first.",
      columns: [
        { zone: "bust", label: "Bust", helper: "Fullest chest line" },
        { zone: "waist", label: "Waist", helper: "Smallest midsection" },
        { zone: "length", label: "Length", helper: "Underarm / strap to hem" },
      ],
      rows: [
        { size: "XS", values: { bust: [78, 82], waist: [62, 66], length: 42 }, stockHint: stockBadge(stock, 0) },
        { size: "S", values: { bust: [83, 87], waist: [67, 71], length: 44 }, stockHint: stockBadge(stock, 1) },
        { size: "M", values: { bust: [88, 93], waist: [72, 77], length: 46 }, stockHint: stockBadge(stock, 2) },
        { size: "L", values: { bust: [94, 100], waist: [78, 84], length: 48 }, stockHint: stockBadge(stock, 3) },
        { size: "XL", values: { bust: [101, 107], waist: [85, 92], length: 50 }, stockHint: stockBadge(stock, 4) },
        { size: "XXL", values: { bust: [108, 115], waist: [93, 100], length: 51 }, stockHint: stockBadge(stock, 5) },
      ],
    };
  }

  if (kind === "innerwear") {
    return {
      kind,
      silhouetteLabel: "Contoured Innerwear Anatomy",
      fitType,
      fabricStretch,
      modelReference: "Fitted smoothly without compressing ribcage",
      sizeNote: "Measure snug around the ribcage (underbust) and comfortably across the fullest bust.",
      columns: [
        { zone: "bust", label: "Bust", helper: "Fullest bust point" },
        { zone: "underbust", label: "Underbust", helper: "Snug ribcage band" },
        { zone: "waist", label: "Waist", helper: "Natural waist" },
        { zone: "hip", label: "Hip", helper: "Fullest seat" },
      ],
      rows: [
        { size: "XS", values: { bust: [77, 81], underbust: [65, 69], waist: [61, 65], hip: [85, 89] }, stockHint: stockBadge(stock, 0) },
        { size: "S", values: { bust: [82, 86], underbust: [70, 74], waist: [66, 70], hip: [90, 94] }, stockHint: stockBadge(stock, 1) },
        { size: "M", values: { bust: [87, 92], underbust: [75, 79], waist: [71, 76], hip: [95, 100] }, stockHint: stockBadge(stock, 2) },
        { size: "L", values: { bust: [93, 99], underbust: [80, 85], waist: [77, 83], hip: [101, 107] }, stockHint: stockBadge(stock, 3) },
        { size: "XL", values: { bust: [100, 106], underbust: [86, 91], waist: [84, 90], hip: [108, 114] }, stockHint: stockBadge(stock, 4) },
        { size: "XXL", values: { bust: [107, 113], underbust: [92, 97], waist: [91, 98], hip: [115, 122] }, stockHint: stockBadge(stock, 5) },
      ],
    };
  }

  const baseDressLen = lengthTag === "Maxi" ? 132 : lengthTag === "Midi" ? 108 : 84;
  return {
    kind: "dress",
    silhouetteLabel: `${lengthTag} Dress Body Anatomy`,
    fitType,
    fabricStretch,
    modelReference: "Model is 174 cm (5'8.5\"), 84 / 64 / 91 cm, wearing S",
    sizeNote: `Body-skimming measurements in ${lengthTag.toLowerCase()} length. If between sizes on non-stretch fabrics, prioritize bust & waist.`,
    columns: [
      { zone: "bust", label: "Bust", helper: "Fullest chest circumference" },
      { zone: "waist", label: "Waist", helper: "Narrowest natural waist" },
      { zone: "hip", label: "Hip", helper: "20 cm below waist" },
      { zone: "length", label: "Dress Length", helper: "Shoulder to hem" },
    ],
    rows: [
      { size: "XS", values: { bust: [78, 82], waist: [61, 65], hip: [86, 90], length: baseDressLen }, stockHint: stockBadge(stock, 0) },
      { size: "S", values: { bust: [83, 87], waist: [66, 70], hip: [91, 95], length: baseDressLen + 2 }, stockHint: stockBadge(stock, 1) },
      { size: "M", values: { bust: [88, 93], waist: [71, 76], hip: [96, 101], length: baseDressLen + 3 }, stockHint: stockBadge(stock, 2) },
      { size: "L", values: { bust: [94, 100], waist: [77, 83], hip: [102, 108], length: baseDressLen + 5 }, stockHint: stockBadge(stock, 3) },
      { size: "XL", values: { bust: [101, 107], waist: [84, 91], hip: [109, 115], length: baseDressLen + 6 }, stockHint: stockBadge(stock, 4) },
      { size: "XXL", values: { bust: [108, 115], waist: [92, 99], hip: [116, 123], length: baseDressLen + 7 }, stockHint: stockBadge(stock, 5) },
    ],
  };
}

export function recommendSizeForMeasurements(
  profile: ProductSizeProfile,
  measurements: UserBodyMeasurements,
): { size: ProductSize | "Free Size"; note: string } | null {
  if (profile.kind === "saree") {
    return {
      size: "Free Size",
      note: "Drape fits all heights and frames; tailor the 0.80 m blouse fabric to your exact measurements.",
    };
  }

  if (profile.kind === "footwear") {
    if (!measurements.footCm || measurements.footCm < 15) return null;
    for (const row of profile.rows) {
      const len = row.values.footLength;
      if (typeof len === "number" && measurements.footCm <= len) {
        return {
          size: row.size,
          note: `Matches heel-to-toe length up to ${len} cm.`,
        };
      }
    }
    const largest = profile.rows[profile.rows.length - 1];
    return {
      size: largest.size,
      note: `Largest available fit (${largest.values.footLength} cm).`,
    };
  }

  const relevantZones: Array<{ key: keyof UserBodyMeasurements; zone: AnatomyZoneId }> =
    profile.kind === "skirts"
      ? [
          { key: "waistCm", zone: "waist" },
          { key: "hipCm", zone: "hip" },
        ]
      : profile.kind === "tshirt"
        ? [{ key: "bustCm", zone: "chest" }]
        : [
            { key: "bustCm", zone: "bust" },
            { key: "waistCm", zone: "waist" },
            { key: "hipCm", zone: "hip" },
          ];

  const activeInputs = relevantZones.filter(({ key }) => {
    const val = measurements[key];
    return typeof val === "number" && Number.isFinite(val) && val > 30;
  });

  if (activeInputs.length === 0) return null;

  let bestRow: SizeMeasurementRow | null = null;
  let bestScore = Infinity;

  for (const row of profile.rows) {
    let penalty = 0;
    for (const { key, zone } of activeInputs) {
      const val = measurements[key]!;
      const range = row.values[zone];
      if (!Array.isArray(range)) continue;
      const [min, max] = range;
      if (val < min) penalty += (min - val) * 0.9;
      else if (val > max) penalty += (val - max) * 1.4; // Prefer sizing up slightly rather than tight pull.
    }
    if (penalty < bestScore) {
      bestScore = penalty;
      bestRow = row;
    }
  }

  if (!bestRow) return null;
  const note =
    bestScore <= 1
      ? `Ideal match for your entered ${activeInputs.length > 1 ? "measurements" : "measurement"}.`
      : `Closest comfortable fit (prioritizing ease without tight pull).`;
  return { size: bestRow.size, note };
}
