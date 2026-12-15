import { storeMeta } from "@/config/storeMeta";
import { LegalLayout, LegalParagraph } from "@/pages/legal/LegalLayout";
import { usePageMeta } from "@/hooks/usePageMeta";

const sections = [
  { title: "Introduction and acceptance", content: <LegalParagraph>These terms govern use of the FSOCIETY storefront. By using this website, you agree to applicable Indian laws and these terms, subject to statutory consumer rights.</LegalParagraph> },
  { title: "Eligibility and accounts", content: <LegalParagraph>You may browse and prepare checkout as a guest or register an account with email and password. Keep credentials secure and provide accurate shipping contact information.</LegalParagraph> },
  { title: "Products, pricing & shipping transparency", content: <LegalParagraph>Prices and stock levels are returned live by the catalogue API. Standard shipping fees, free-shipping thresholds, and optional COD verification charges are disclosed upfront prior to checkout confirmation, with zero hidden drip fees. See Shipping &amp; Returns for dispatch timelines.</LegalParagraph> },
  { title: "Orders and payment status", content: <LegalParagraph>Until live gateway webhooks and server-side order recording are activated, checkout provides an order estimate and does not process payments or accept binding orders.</LegalParagraph> },
  { title: "Returns, cancellations & grievance redressal", content: <LegalParagraph>Cancellations prior to dispatch and returns/exchanges on unworn items follow the Shipping &amp; Returns policy. Mandatory protections under the Consumer Protection Act, 2019 and E-Commerce Rules, 2020 apply in full.</LegalParagraph> },
  { title: "Governing law and contact", content: <LegalParagraph>Subject to applicable laws of India. Operator: <strong className="text-[var(--color-paper)]">{storeMeta.legalName}</strong> · Contact: <strong className="text-[var(--color-paper)]">{storeMeta.contactEmail}</strong> · Grievance Officer: <strong className="text-[var(--color-paper)]">{storeMeta.grievanceOfficer}</strong> (<strong className="text-[var(--color-paper)]">{storeMeta.grievanceEmail}</strong>) · Address: <strong className="text-[var(--color-paper)]">{storeMeta.businessAddress}</strong>.</LegalParagraph> },
];

export default function TermsOfServicePage() {
  usePageMeta("Terms of Service | FSOCIETY", "Review the terms for using the FSOCIETY storefront and its current checkout flow.", "/terms-of-service");
  return <LegalLayout title="Terms of Service" updated="9 November 2026" sections={sections} />;
}
