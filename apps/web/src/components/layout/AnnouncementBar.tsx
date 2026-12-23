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
      className="relative z-20 mx-auto mb-2 flex max-w-6xl items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/20 px-3 py-1 text-[11px] text-[var(--color-paper)] backdrop-blur-md"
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
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--color-paper)]/75 transition-colors hover:bg-white/10 hover:text-[var(--color-paper)]"
      >
        <X size={12} aria-hidden="true" />
      </button>
    </div>
  );
}
