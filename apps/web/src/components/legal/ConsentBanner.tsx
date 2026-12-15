import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { enterTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePreferencesStore } from "@/stores/preferencesStore";

/**
 * Granular opt-in consent notice. Personalization is unchecked by default and
 * never pre-ticked (aligned with India DPDP & CCPA dark-pattern rules).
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
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={reduceMotion ? { duration: 0.12 } : enterTransition}
          className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-lg rounded-3xl border border-white/15 bg-[var(--color-panel)]/95 p-4 text-xs text-[var(--color-steel)] shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:right-auto sm:p-5"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-signal)]">
            Privacy control
          </p>
          <p className="mt-1.5 leading-relaxed text-[var(--color-paper)]">
            Essential storage keeps your bag and wishlist working locally. Enable optional style personalization only if you want tailored recommendations.{" "}
            <Link to="/privacy-policy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
          </p>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[var(--color-steel)]">
            <input
              type="checkbox"
              checked={personalizeChecked}
              onChange={(e) => setPersonalizeChecked(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-signal)]"
            />
            <span>Remember my viewed styles for personalized suggestions</span>
          </label>

          <div className="mt-3.5 flex flex-wrap gap-2">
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
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
