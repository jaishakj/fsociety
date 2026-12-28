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
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          transition={reduceMotion ? { duration: 0.12 } : enterTransition}
          className="mono-surface-bar fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-6xl rounded-[4px] px-4 py-3 text-xs text-[var(--text-muted)] sm:inset-x-6 sm:bottom-4"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="leading-relaxed text-[var(--text)]">
                Essential browser storage keeps your bag and wishlist working.{" "}
                <Link to="/privacy-policy" className="underline underline-offset-2">
                  Privacy Policy
                </Link>
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-muted)]">
                <input
                  type="checkbox"
                  checked={personalizeChecked}
                  onChange={(e) => setPersonalizeChecked(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--text)]"
                />
                <span>Remember viewed styles for personalized suggestions</span>
              </label>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setConsent({ decided: true, functional: true, personalization: false })
                }
                className="min-h-9 whitespace-nowrap rounded-[4px] border border-[var(--border-strong)] bg-transparent px-3.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-2)]"
              >
                Essential only
              </button>
              <button
                type="button"
                onClick={() =>
                  setConsent({
                    decided: true,
                    functional: true,
                    personalization: personalizeChecked,
                  })
                }
                className="min-h-9 whitespace-nowrap rounded-[4px] bg-[var(--inverse-bg)] px-4 text-xs font-medium text-[var(--inverse-text)] transition-opacity hover:opacity-90"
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
