import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { enterTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePreferencesStore } from "@/stores/preferencesStore";

/**
 * Non-blocking bottom privacy bar. Personalization is unchecked by default and
 * never pre-ticked (aligned with India DPDP & CCPA rules).
 */
export function ConsentBanner() {
  const consent = usePreferencesStore((state) => state.consent);
  const setConsent = usePreferencesStore((state) => state.setConsent);
  const reduceMotion = useReducedMotion();
  const [personalizeChecked, setPersonalizeChecked] = useState(false);

  return (
    <AnimatePresence>
      {!consent.decided ? (
        <motion.aside
          aria-label="Privacy and personalization preferences"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={reduceMotion ? { duration: 0.12 } : enterTransition}
          className="apple-glass-pill fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-6xl rounded-2xl px-4 py-3 text-xs text-[var(--color-steel)] sm:inset-x-5 sm:bottom-4 sm:px-5"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="leading-relaxed text-[var(--color-paper)]">
                Essential browser storage keeps your bag and wishlist working.{" "}
                <Link to="/privacy-policy" className="underline underline-offset-2">
                  Privacy Policy
                </Link>
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--color-steel)]">
                <input
                  type="checkbox"
                  checked={personalizeChecked}
                  onChange={(e) => setPersonalizeChecked(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--color-signal)]"
                />
                <span>Remember viewed styles for personalized suggestions</span>
              </label>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                data-cursor
                onClick={() =>
                  setConsent({ decided: true, functional: true, personalization: false })
                }
                className="min-h-9 rounded-full border border-white/20 bg-white/[0.06] px-3.5 text-xs font-medium text-[var(--color-paper)] transition-colors hover:bg-white/[0.12]"
              >
                Essential only
              </button>
              <button
                type="button"
                data-cursor
                onClick={() =>
                  setConsent({
                    decided: true,
                    functional: true,
                    personalization: personalizeChecked,
                  })
                }
                className="min-h-9 rounded-full bg-[var(--color-signal)] px-4 text-xs font-semibold text-[#fff8f6] shadow-[0_6px_18px_-6px_rgba(255,69,58,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all hover:brightness-110"
              >
                Save preferences
              </button>
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
