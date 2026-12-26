/**
 * Single feature flag and configuration for FSOCIETY's Christmas theme layer.
 * Setting CHRISTMAS_THEME = false cleanly removes every Christmas element,
 * including snow, Santa caps, banners, ribbons, lights, favicon, OG image, and title suffix.
 *
 * The theme also auto-disables after 1 Jan 2027 00:00 IST.
 */
export const CHRISTMAS_THEME = true;
export const CHRISTMAS_END_ISO = "2027-01-01T00:00:00+05:30";

export const CHRISTMAS_COLORS = {
  red: "#C1272D",
  burgundy: "#5E0F18",
  pine: "#14532D",
  gold: "#D4A017",
  snow: "#FFF8EC",
} as const;

export const CHRISTMAS_OFFER = {
  label: "Christmas Edit",
  code: "SEIICHI69",
  discountINR: 69,
  minOrderINR: 699,
  freeShippingINR: 1999,
  announcementText:
    "Christmas Edit is live · SEIICHI69 for ₹69 off ₹699+ · Free shipping over ₹1,999 · COD available",
} as const;

export const CHRISTMAS_TITLE_SUFFIX = " · Christmas Edit";
export const CHRISTMAS_FAVICON_PATH = "/favicon-christmas.svg";
export const DEFAULT_FAVICON_PATH = "/favicon.svg";
export const CHRISTMAS_OG_IMAGE_PATH = "/og-christmas.png";

export function isChristmasActive(now: Date = new Date()): boolean {
  if (!CHRISTMAS_THEME) return false;
  const endMs = Date.parse(CHRISTMAS_END_ISO);
  if (Number.isFinite(endMs) && now.getTime() >= endMs) return false;
  return true;
}

export function formatChristmasPageTitle(baseTitle: string, now: Date = new Date()): string {
  if (!isChristmasActive(now)) return baseTitle;
  if (/christmas edit/i.test(baseTitle)) return baseTitle;
  return `${baseTitle}${CHRISTMAS_TITLE_SUFFIX}`;
}
