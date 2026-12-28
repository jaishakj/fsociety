import { X } from "lucide-react";
import { useState } from "react";

const DISMISS_KEY = "fsociety.announcement-dismissed";

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  return (
    <div
      role="region"
      aria-label="Store offer announcement"
      className="relative z-30 border-b border-[var(--border)] bg-[var(--inverse-bg)] text-[var(--inverse-text)]"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
        <span className="w-6 shrink-0" aria-hidden="true" />
        <p className="text-center font-mono text-xs font-medium leading-snug tracking-wide">
          SEIICHI69 for ₹69 off ₹699+ · Free shipping over ₹1,999 · COD available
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
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] text-[var(--inverse-text)]/70 transition-colors hover:bg-black/10 hover:text-[var(--inverse-text)]"
        >
          <X size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
