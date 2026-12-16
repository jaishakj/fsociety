import { storeMeta } from "@/config/storeMeta";
import { usePageMeta } from "@/hooks/usePageMeta";
import { LegalLayout, LegalParagraph } from "@/pages/legal/LegalLayout";

const sections = [
  {
    title: "Introduction",
    content: (
      <LegalParagraph>
        This Privacy Policy explains how {storeMeta.legalName} (&ldquo;FSOCIETY&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, uses, and protects your personal information when you browse our storefront, create an account, or place an order.
      </LegalParagraph>
    ),
  },
  {
    title: "Information we collect",
    content: (
      <>
        <LegalParagraph>
          When you shop or contact us, we collect the information you provide directly: your name, email address, mobile number, delivery address, PIN code, and order details.
        </LegalParagraph>
        <LegalParagraph>
          If you create an account, we store your email address, an encrypted password, and any saved shipping addresses you add so you can check out faster on future visits.
        </LegalParagraph>
        <LegalParagraph>
          You can also browse and complete orders as a guest without creating an account.
        </LegalParagraph>
      </>
    ),
  },
  {
    title: "Information you provide",
    content: (
      <LegalParagraph>
        Details you enter during checkout, account registration, or customer support inquiries are used strictly to process your orders, arrange courier delivery, and assist you with questions, exchanges, or returns. Please do not submit sensitive personal information in general text fields.
      </LegalParagraph>
    ),
  },
  {
    title: "Account security",
    content: (
      <LegalParagraph>
        Account passwords are protected using one-way cryptographic hashing and are never stored or accessible in readable form. Your delivery contact details are stored securely and are accessible only to your signed-in account and authorized store personnel fulfilling your order.
      </LegalParagraph>
    ),
  },
  {
    title: "Orders and payments",
    content: (
      <LegalParagraph>
        Checkout displays item subtotals, any applied promo discounts, shipping charges, and Cash on Delivery (COD) handling fees upfront before you place an order. Online prepaid payments (UPI, cards, and net banking) are processed securely through our payment gateway partner; we do not store your card numbers, CVV, or UPI PINs on our servers.
      </LegalParagraph>
    ),
  },
  {
    title: "Device and technical data",
    content: (
      <LegalParagraph>
        When your browser loads pages, images, or storefront data, our hosting and infrastructure providers automatically process standard technical request data such as your IP address, browser type, and requested URLs to keep the website reliable and secure.
      </LegalParagraph>
    ),
  },
  {
    title: "Browser storage & preferences",
    content: (
      <LegalParagraph>
        We use essential browser storage to remember the items in your shopping bag, your wishlist, saved delivery addresses, and site preferences across visits. Optional browsing history features (such as recently viewed styles) can be disabled, exported, or cleared at any time from your{" "}
        <strong className="text-[var(--color-paper)]">Preferences &amp; Style</strong> settings.
      </LegalParagraph>
    ),
  },
  {
    title: "How we use your information",
    content: (
      <LegalParagraph>
        We use your information to display our catalogue, maintain your bag and wishlist, process and deliver orders, verify COD or online payments, communicate order updates, prevent fraud, and respond to customer support or grievance requests.
      </LegalParagraph>
    ),
  },
  {
    title: "Your rights and data controls",
    content: (
      <LegalParagraph>
        You can export or wipe all browser-saved preferences, lists, and addresses at any time in{" "}
        <strong className="text-[var(--color-paper)]">/settings</strong>. To request access to, correction of, or deletion of your account or order records, write to us at{" "}
        <a href={`mailto:${storeMeta.privacyEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.privacyEmail}
        </a>
        .
      </LegalParagraph>
    ),
  },
  {
    title: "Grievance Officer & Contact",
    content: (
      <LegalParagraph>
        Store operator: <strong className="text-[var(--color-paper)]">{storeMeta.legalName}</strong> · Privacy contact:{" "}
        <a href={`mailto:${storeMeta.privacyEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.privacyEmail}
        </a>{" "}
        · Phone / WhatsApp:{" "}
        <a href={storeMeta.phoneHref} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.phoneDisplay}
        </a>{" "}
        · Grievance Officer: <strong className="text-[var(--color-paper)]">{storeMeta.grievanceOfficer}</strong> (
        <a href={`mailto:${storeMeta.grievanceEmail}`} className="text-[var(--color-paper)] underline underline-offset-4">
          {storeMeta.grievanceEmail}
        </a>
        ) · Address: <strong className="text-[var(--color-paper)]">{storeMeta.businessAddress}</strong>.
      </LegalParagraph>
    ),
  },
];

export default function PrivacyPolicyPage() {
  usePageMeta(
    "Privacy Policy | FSOCIETY",
    "Read how FSOCIETY handles your account, bag, delivery details, and payment information.",
    "/privacy-policy",
  );
  return <LegalLayout title="Privacy Policy" updated="16 December 2026" sections={sections} />;
}
