export interface PincodeEstimate {
  pincode: string;
  serviceable: boolean;
  cityHint: string;
  regionLabel: string;
  codAvailable: boolean;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  windowLabel: string;
  shippingFeeInr: number;
}

const PIN_PREFIX_ZONES: Array<{
  prefixes: string[];
  cityHint: string;
  regionLabel: string;
  days: [number, number];
  codAvailable: boolean;
}> = [
  { prefixes: ["600", "601", "602", "603"], cityHint: "Chennai Metro", regionLabel: "Local dispatch hub", days: [1, 2], codAvailable: true },
  { prefixes: ["560", "500", "641", "682"], cityHint: "South Metro (BLR / HYD / CBE / COK)", regionLabel: "South express corridor", days: [2, 3], codAvailable: true },
  { prefixes: ["400", "401", "411", "110", "122", "201", "700", "380"], cityHint: "Tier-1 Metro", regionLabel: "Air express lane", days: [3, 4], codAvailable: true },
  { prefixes: ["6", "5"], cityHint: "Southern India", regionLabel: "Regional surface", days: [3, 5], codAvailable: true },
  { prefixes: ["4", "3", "1", "2", "7", "8"], cityHint: "Pan-India Standard", regionLabel: "National courier", days: [4, 6], codAvailable: true },
];

export const FREE_SHIPPING_THRESHOLD_INR = 1999;
export const STANDARD_SHIPPING_FEE_INR = 149;
export const COD_VERIFICATION_FEE_INR = 49;

export function normalizePincode(input: string): string {
  return input.replace(/\D/g, "").slice(0, 6);
}

export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode);
}

function formatDeliveryDate(offsetDays: number, now = new Date()): string {
  const target = new Date(now);
  target.setDate(target.getDate() + offsetDays);
  return target.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function estimatePincodeDelivery(
  rawPincode: string,
  orderSubtotalInr = 0,
  now = new Date(),
): PincodeEstimate | null {
  const pincode = normalizePincode(rawPincode);
  if (!isValidIndianPincode(pincode)) return null;

  const zone =
    PIN_PREFIX_ZONES.find((entry) => entry.prefixes.some((prefix) => pincode.startsWith(prefix))) ??
    { cityHint: "Rest of India", regionLabel: "Extended courier", days: [5, 8] as [number, number], codAvailable: false };

  const [minDays, maxDays] = zone.days;
  const startLabel = formatDeliveryDate(minDays, now);
  const endLabel = formatDeliveryDate(maxDays, now);
  const shippingFeeInr = orderSubtotalInr >= FREE_SHIPPING_THRESHOLD_INR ? 0 : STANDARD_SHIPPING_FEE_INR;

  return {
    pincode,
    serviceable: true,
    cityHint: zone.cityHint,
    regionLabel: zone.regionLabel,
    codAvailable: zone.codAvailable,
    estimatedDaysMin: minDays,
    estimatedDaysMax: maxDays,
    windowLabel: `Est. ${startLabel} – ${endLabel}`,
    shippingFeeInr,
  };
}

export function calculateShippingFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD_INR ? 0 : STANDARD_SHIPPING_FEE_INR;
}
