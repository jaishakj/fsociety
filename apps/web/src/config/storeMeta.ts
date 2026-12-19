const envLegalName = (import.meta.env.VITE_STORE_LEGAL_NAME || "").trim();
const envStreetAddress = (
  import.meta.env.VITE_BUSINESS_STREET_ADDRESS ||
  import.meta.env.VITE_BUSINESS_ADDRESS ||
  ""
).trim();
const envGstin = (import.meta.env.VITE_STORE_GSTIN || "").trim();

export const storeMeta = {
  brandName: "FSOCIETY",
  // Owner-supplied via environment variables — never invent legal entities, street addresses, or GSTINs.
  legalEntityName: envLegalName,
  legalName: envLegalName || "Fsociety",
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL || "seiichi.na.osabe@gmail.com",
  privacyEmail: import.meta.env.VITE_PRIVACY_EMAIL || "seiichi.na.osabe@gmail.com",
  grievanceOfficer: import.meta.env.VITE_GRIEVANCE_OFFICER || "Wasabe",
  grievanceEmail: import.meta.env.VITE_GRIEVANCE_EMAIL || "seiichi.na.osabe@gmail.com",
  businessStreetAddress: envStreetAddress,
  businessAddress: envStreetAddress || "Chennai, TN, India",
  gstin: envGstin,
  dispatchOrigin: "Chennai, Tamil Nadu, India (600001)",
  phoneDisplay: "+91 94888 53317",
  phoneHref: "tel:+919488853317",
  whatsappUrl: import.meta.env.VITE_WHATSAPP_URL || "https://wa.me/919488853317",
  instagramHandle: "@seiichi.osabe",
  instagramUrl: "https://www.instagram.com/seiichi.osabe/",
};
