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
          className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/15 bg-[var(--color-panel)]/95 px-4 py-3 text-xs text-[var(--color-steel)] shadow-[0_-12px_36px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:px-6"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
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
                className="min-h-9 rounded-full border border-white/15 px-3.5 text-xs text-[var(--color-paper)] hover:bg-white/5"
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
                className="min-h-9 rounded-full bg-[var(--color-signal)] px-4 text-xs font-medium text-[var(--color-void)]"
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
