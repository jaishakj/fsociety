import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { enterTransition } from "@/animations/presets";
import { isBottomBarHiddenRoute } from "@/components/layout/NavBar";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePreferencesStore } from "@/stores/preferencesStore";

/**
 * Non-blocking bottom privacy bar on an explicit Ink context (`mono-surface-bar`).
 * Personalization is unchecked by default (aligned with India DPDP & CCPA rules).
 */
export function ConsentBanner() {
  const consent = usePreferencesStore((state) => state.consent);
  const setConsent = usePreferencesStore((state) => state.setConsent);
  const { pathname } = useLocation();
  const hasBottomBar = !isBottomBarHiddenRoute(pathname);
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
          className={`mono-surface-bar fixed inset-x-3 z-[60] mx-auto max-w-6xl rounded-[6px] px-4 py-3 text-xs sm:inset-x-6 md:bottom-4 ${
            hasBottomBar ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]" : "bottom-3"
          }`}
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="leading-relaxed text-[#F0EDE1]">
                Essential browser storage keeps your bag and wishlist working.{" "}
                <Link to="/privacy-policy" className="text-[#FF4D14] underline underline-offset-2 hover:text-[#F0EDE1]">
                  Privacy Policy
                </Link>
              </p>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[#D9D2C2]">
                <input
                  type="checkbox"
                  checked={personalizeChecked}
                  onChange={(e) => setPersonalizeChecked(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#FF4D14]"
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
                className="min-h-9 whitespace-nowrap rounded-[6px] border border-[rgba(240,237,225,0.34)] bg-transparent px-3.5 text-xs font-medium text-[#F0EDE1] transition-colors hover:bg-white/10"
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
                className="min-h-9 whitespace-nowrap rounded-[6px] bg-[#FF4D14] px-4 text-xs font-bold text-[#171512] transition-colors hover:bg-[#E03E09]"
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
