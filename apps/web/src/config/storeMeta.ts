export const storeMeta = {
  brandName: "FSOCIETY",
  legalName: import.meta.env.VITE_STORE_LEGAL_NAME || "[STORE LEGAL NAME — REQUIRED]",
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL || "[BUSINESS CONTACT EMAIL — REQUIRED]",
  privacyEmail: import.meta.env.VITE_PRIVACY_EMAIL || "[PRIVACY CONTACT EMAIL — REQUIRED]",
  grievanceOfficer: import.meta.env.VITE_GRIEVANCE_OFFICER || "[GRIEVANCE OFFICER NAME — REQUIRED]",
  grievanceEmail: import.meta.env.VITE_GRIEVANCE_EMAIL || "[GRIEVANCE EMAIL — REQUIRED]",
  businessAddress: import.meta.env.VITE_BUSINESS_ADDRESS || "[BUSINESS ADDRESS — REQUIRED]",
  dispatchOrigin: "Chennai, Tamil Nadu, India (600001)",
  whatsappUrl: import.meta.env.VITE_WHATSAPP_URL || "",
};
