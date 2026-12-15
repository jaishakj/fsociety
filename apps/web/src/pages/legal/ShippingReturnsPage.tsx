import { storeMeta } from "@/config/storeMeta";
import { usePageMeta } from "@/hooks/usePageMeta";
import { FREE_SHIPPING_THRESHOLD_INR, STANDARD_SHIPPING_FEE_INR, COD_VERIFICATION_FEE_INR } from "@/lib/pincodeServiceability";
import { LegalLayout, LegalParagraph } from "@/pages/legal/LegalLayout";

const sections = [
  {
    title: "Shipping & dispatch",
    content: (
      <LegalParagraph>
        Orders dispatch from <strong className="text-[var(--color-paper)]">{storeMeta.dispatchOrigin}</strong>. Estimated delivery windows vary by pincode (1–2 days for Chennai metro, 2–4 days for major metro corridors, and 4–6 days pan-India). Shipping is free on prepaid orders above ₹{FREE_SHIPPING_THRESHOLD_INR.toLocaleString("en-IN")}; standard shipping below that threshold is ₹{STANDARD_SHIPPING_FEE_INR} and shown upfront before checkout confirmation.
      </LegalParagraph>
    ),
  },
  {
    title: "Cash on Delivery (COD) policy",
    content: (
      <LegalParagraph>
        When enabled for your pincode, Cash on Delivery carries a transparent ₹{COD_VERIFICATION_FEE_INR} COD verification &amp; handling charge displayed upfront in Checkout—never added at the final screen. Extended rural pincodes require prepaid checkout.
      </LegalParagraph>
    ),
  },
  {
    title: "Cancellations, returns & exchanges",
    content: (
      <LegalParagraph>
        Customers may cancel orders prior to courier dispatch and request returns or size exchanges on unworn apparel with original tags intact within the published return window once live order processing is active. To reduce size-related returns, consult the interactive Body Anatomy Size Chart available on every product page before ordering.
      </LegalParagraph>
    ),
  },
  {
    title: "Grievance Officer & Consumer Redressal (India E-Commerce Rules)",
    content: (
      <LegalParagraph>
        Operator: <strong className="text-[var(--color-paper)]">{storeMeta.legalName}</strong>. Grievance Officer:{" "}
        <strong className="text-[var(--color-paper)]">{storeMeta.grievanceOfficer}</strong> · Email:{" "}
        <strong className="text-[var(--color-paper)]">{storeMeta.grievanceEmail}</strong> · Business address:{" "}
        <strong className="text-[var(--color-paper)]">{storeMeta.businessAddress}</strong>. Complaints should be acknowledged within 48 hours and resolved within 1 month in accordance with the Consumer Protection (E-Commerce) Rules, 2020.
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
  return <LegalLayout title="Shipping, Returns & Grievance" updated="15 December 2026" sections={sections} />;
}
