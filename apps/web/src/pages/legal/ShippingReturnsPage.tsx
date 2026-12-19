import { storeMeta } from "@/config/storeMeta";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  COD_VERIFICATION_FEE_INR,
  FREE_SHIPPING_THRESHOLD_INR,
  STANDARD_SHIPPING_FEE_INR,
} from "@/lib/pincodeServiceability";
import { LegalLayout, LegalParagraph } from "@/pages/legal/LegalLayout";

const sections = [
  {
    title: "Shipping & dispatch",
    content: (
      <LegalParagraph>
        Orders dispatch from <strong className="text-[var(--color-paper)]">{storeMeta.dispatchOrigin}</strong>. Estimated delivery windows vary by pincode (1–2 days for Chennai metro, 2–4 days for major metro corridors, and 4–6 days pan-India). Shipping is free on orders of ₹{FREE_SHIPPING_THRESHOLD_INR.toLocaleString("en-IN")} or more (after any promo discounts); standard shipping below that threshold is ₹{STANDARD_SHIPPING_FEE_INR} and shown upfront before checkout confirmation.
      </LegalParagraph>
    ),
  },
  {
    title: "Cash on Delivery (COD) policy",
    content: (
      <LegalParagraph>
        When enabled for your pincode, Cash on Delivery carries a transparent ₹{COD_VERIFICATION_FEE_INR} COD verification &amp; handling charge displayed upfront in Checkout—never added unexpectedly at the final screen. Extended rural pincodes require prepaid checkout.
      </LegalParagraph>
    ),
  },
  {
    title: "Cancellations, returns & exchanges",
    content: (
      <LegalParagraph>
        You may request order cancellation prior to courier dispatch, or request a return or size exchange on unworn apparel with original tags intact by contacting us on{" "}
        <a href={`mailto:${storeMeta.contactEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.contactEmail}
        </a>{" "}
        or WhatsApp at{" "}
        <a href={storeMeta.whatsappUrl} target="_blank" rel="noreferrer" className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.phoneDisplay}
        </a>{" "}
        with your Order ID. To minimize size-related returns, consult the Body Anatomy Size Chart available on every product page before ordering.
      </LegalParagraph>
    ),
  },
  {
    title: "Grievance Officer & Consumer Redressal (India E-Commerce Rules)",
    content: (
      <LegalParagraph>
        Operator: <strong className="text-[var(--color-paper)]">{storeMeta.legalName}</strong> · Grievance Officer:{" "}
        <strong className="text-[var(--color-paper)]">{storeMeta.grievanceOfficer}</strong> · Email:{" "}
        <a href={`mailto:${storeMeta.grievanceEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.grievanceEmail}
        </a>{" "}
        · Phone:{" "}
        <a href={storeMeta.phoneHref} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.phoneDisplay}
        </a>{" "}
        · Business address: <strong className="text-[var(--color-paper)]">{storeMeta.businessStreetAddress || storeMeta.businessAddress}</strong> · GSTIN:{" "}
        <strong className="text-[var(--color-paper)]">{storeMeta.gstin || "Available on request / tax invoice"}</strong>. Complaints are acknowledged within 48 hours and resolved within 1 month in accordance with the Consumer Protection (E-Commerce) Rules, 2020.
      </LegalParagraph>
    ),
  },
];

export default function ShippingReturnsPage() {
  usePageMeta(
    "Shipping, Returns & Grievance | FSOCIETY",
    "Transparent shipping fees, COD rules, returns guidance, and India E-Commerce grievance contact.",
    "/shipping",
  );
  return <LegalLayout title="Shipping, Returns & Grievance" updated="16 December 2026" sections={sections} />;
}
