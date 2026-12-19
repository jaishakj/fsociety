import { storeMeta } from "@/config/storeMeta";
import { usePageMeta } from "@/hooks/usePageMeta";
import { LegalLayout, LegalParagraph } from "@/pages/legal/LegalLayout";

const sections = [
  {
    title: "Introduction and acceptance",
    content: (
      <LegalParagraph>
        These terms govern your use of the {storeMeta.brandName} storefront operated by {storeMeta.legalName}. By browsing or placing an order on this website, you agree to applicable Indian laws and these terms, subject to your statutory consumer rights.
      </LegalParagraph>
    ),
  },
  {
    title: "Eligibility and accounts",
    content: (
      <LegalParagraph>
        You may browse and place orders as a guest or register an account with an email address and password. Please keep your account credentials secure and provide accurate recipient, mobile number, and delivery address details so couriers can complete delivery.
      </LegalParagraph>
    ),
  },
  {
    title: "Products, pricing & shipping transparency",
    content: (
      <LegalParagraph>
        Product prices and stock availability are displayed live in Indian Rupees (INR). Standard shipping fees, free-shipping thresholds, promo code terms, and optional Cash on Delivery verification charges are disclosed upfront prior to order confirmation, with zero hidden fees.
      </LegalParagraph>
    ),
  },
  {
    title: "Orders and payment confirmation",
    content: (
      <LegalParagraph>
        Prepaid orders (UPI, cards, and net banking) are confirmed once payment is verified by the payment gateway. Cash on Delivery orders are confirmed at checkout subject to pincode serviceability and stock availability. In the rare event an item goes out of stock or a payment verification fails, no order is fulfilled and any captured payment is eligible for a full refund.
      </LegalParagraph>
    ),
  },
  {
    title: "Returns, cancellations & grievance redressal",
    content: (
      <LegalParagraph>
        Cancellations prior to dispatch and returns or size exchanges on unworn items follow our Shipping &amp; Returns policy. Mandatory protections under the Consumer Protection Act, 2019 and Consumer Protection (E-Commerce) Rules, 2020 apply in full.
      </LegalParagraph>
    ),
  },
  {
    title: "Governing law and contact",
    content: (
      <LegalParagraph>
        Subject to applicable laws of India. Operator: <strong className="text-[var(--color-paper)]">{storeMeta.legalName}</strong> · Contact:{" "}
        <a href={`mailto:${storeMeta.contactEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.contactEmail}
        </a>{" "}
        · Phone:{" "}
        <a href={storeMeta.phoneHref} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.phoneDisplay}
        </a>{" "}
        · Grievance Officer: <strong className="text-[var(--color-paper)]">{storeMeta.grievanceOfficer}</strong> (
        <a href={`mailto:${storeMeta.grievanceEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.grievanceEmail}
        </a>
        ) · Address: <strong className="text-[var(--color-paper)]">{storeMeta.businessStreetAddress || storeMeta.businessAddress}</strong> · GSTIN:{" "}
        <strong className="text-[var(--color-paper)]">{storeMeta.gstin || "Available on request / tax invoice"}</strong>.
      </LegalParagraph>
    ),
  },
];

export default function TermsOfServicePage() {
  usePageMeta(
    "Terms of Service | FSOCIETY",
    "Review the terms for shopping and placing orders on FSOCIETY.",
    "/terms-of-service",
  );
  return <LegalLayout title="Terms of Service" updated="16 December 2026" sections={sections} />;
}
