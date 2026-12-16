import { Lock } from "lucide-react";

const ACCEPTED_PAYMENT_METHODS = [
  "UPI",
  "Visa",
  "Mastercard",
  "RuPay",
  "NetBanking",
  "Cash on Delivery",
] as const;

export function PaymentBadges({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--color-steel)]">
        <Lock size={12} className="text-[var(--color-signal)]" aria-hidden="true" />
        <span>Secure checkout</span>
      </span>
      <ul
        aria-label="Accepted payment methods"
        className={`flex flex-wrap items-center gap-1.5 ${compact ? "" : "sm:ml-2"}`}
      >
        {ACCEPTED_PAYMENT_METHODS.map((method) => (
          <li
            key={method}
            className="rounded-md border border-white/10 bg-[var(--color-void)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--color-paper)]/90"
          >
            {method}
          </li>
        ))}
      </ul>
    </div>
  );
}
