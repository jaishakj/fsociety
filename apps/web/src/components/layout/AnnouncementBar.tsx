import { Truck, X } from "lucide-react";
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
      aria-label="Store shipping announcement"
      className="mx-auto mb-2 flex max-w-6xl items-center justify-between gap-2 rounded-full border border-white/10 bg-[var(--color-panel)]/90 px-4 py-1.5 text-[11px] text-[var(--color-paper)]"
    >
      <span className="w-6 shrink-0" aria-hidden="true" />
      <p className="inline-flex items-center gap-2 text-center font-mono tracking-wide">
        <Truck size={12} className="shrink-0 text-[var(--color-signal)]" aria-hidden="true" />
        <span>Free shipping over ₹1,999 &middot; COD available</span>
      </p>
      <button
        type="button"
        data-cursor
        aria-label="Dismiss announcement"
        onClick={() => {
          setDismissed(true);
          try {
            window.sessionStorage.setItem(DISMISS_KEY, "1");
          } catch {
            // Ignore storage errors.
          }
        }}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--color-steel)] transition-colors hover:bg-white/10 hover:text-[var(--color-paper)]"
      >
        <X size={12} aria-hidden="true" />
      </button>
    </div>
  );
}
