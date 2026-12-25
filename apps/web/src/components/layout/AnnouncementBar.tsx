import { Truck, X } from "lucide-react";
import { useState } from "react";

import { SnowflakeIcon } from "@/components/christmas/ChristmasAssets";
import { CHRISTMAS_OFFER, isChristmasActive } from "@/config/christmasTheme";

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

  const christmas = isChristmasActive();

  return (
    <div
      role="region"
      aria-label="Store shipping announcement"
      className={
        christmas
          ? "relative z-20 mx-auto mb-2 flex max-w-6xl items-center justify-between gap-2 rounded-lg border border-[#D4A017]/55 bg-gradient-to-r from-[#5E0F18] via-[#9C1B24] to-[#5E0F18] px-3 py-1.5 text-xs text-[#FFF8EC] shadow-[inset_0_1px_0_rgba(255,248,236,0.18)]"
          : "relative z-20 mx-auto mb-2 flex max-w-6xl items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/20 px-3 py-1 text-xs text-[var(--color-paper)] backdrop-blur-md"
      }
    >
      <span className="w-6 shrink-0" aria-hidden="true" />
      {christmas ? (
        <p className="inline-flex items-center justify-center gap-2 text-center font-medium leading-snug tracking-wide">
          <SnowflakeIcon size={12} className="hidden shrink-0 text-[#D4A017] sm:inline" />
          <span className="max-sm:text-[11px]">{CHRISTMAS_OFFER.announcementText}</span>
          <SnowflakeIcon size={12} className="hidden shrink-0 text-[#D4A017] sm:inline" />
        </p>
      ) : (
        <p className="inline-flex items-center gap-2 text-center font-mono tracking-wide">
          <Truck size={12} className="shrink-0 text-[var(--color-signal)]" aria-hidden="true" />
          <span>Free shipping over ₹1,999 &middot; COD available</span>
        </p>
      )}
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
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-current/80 transition-colors hover:bg-white/10 hover:text-current"
      >
        <X size={12} aria-hidden="true" />
      </button>
    </div>
  );
}
