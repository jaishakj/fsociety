import { Check, X } from "lucide-react";
import { useState } from "react";

const DISMISS_KEY = "fsociety.announcement-dismissed";
const PROMO_CODE = "SEIICHI69";

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [copied, setCopied] = useState(false);

  if (dismissed) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROMO_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Store offer announcement"
      className="relative z-30 border-b border-[var(--ink-line)] bg-[var(--ink)] text-[var(--ink-text)]"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
        <span className="w-6 shrink-0" aria-hidden="true" />
        <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center font-mono text-xs font-medium leading-snug tracking-wide">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy promo code ${PROMO_CODE}`}
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#FF4D14]/60 bg-[#171512] px-1.5 py-0.5 font-semibold text-[#FF4D14] transition-transform hover:scale-[1.03] active:scale-[0.97]"
          >
            {copied ? (
              <>
                <Check size={11} aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <span>{PROMO_CODE}</span>
            )}
          </button>
          <span>for ₹69 off ₹699+ · Free shipping over ₹1,999 · COD available</span>
        </p>
        <button
          type="button"
          aria-label="Dismiss announcement"
          onClick={() => {
            setDismissed(true);
            try {
              window.sessionStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // Ignore storage errors.
            }
          }}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-[var(--ink-muted)] transition-colors hover:bg-white/10 hover:text-[var(--ink-text)]"
        >
          <X size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
