import { motion } from "motion/react";
import { ArrowUp, Instagram, Mail, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Mascot } from "@/components/mascot/Mascot";
import { MOTION_EASE } from "@/components/motion/motionTokens";
import { PaymentBadges } from "@/components/shared/PaymentBadges";
import { storeMeta } from "@/config/storeMeta";
import { useConcepts } from "@/features/reality/hooks/useReality";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function Footer() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const reduceMotion = useReducedMotion();
  const { data: concepts } = useConcepts({ page: 1 });
  const dailyConcept = concepts?.items?.length
    ? concepts.items[Math.floor(Date.now() / 86_400_000) % concepts.items.length]
    : null;

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.max(0, Math.min(1, window.scrollY / max)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const ringSize = 40;
  const stroke = 2.5;
  const r = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <motion.footer
      initial={reduceMotion ? false : { y: 14, opacity: 0.7 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={reduceMotion ? { duration: 0.01 } : { duration: 0.44, ease: MOTION_EASE.outCubic }}
      className="surface-ink mt-16 border-t border-[var(--ink-line)] text-sm text-[var(--ink-muted)]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[1.5fr_0.8fr_0.9fr_1.4fr_0.9fr]">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3">
              <Mascot
                directions="/mascot-directions.webp"
                reactions="/mascot-reactions.webp"
                size={56}
                label="FSOCIETY footer mascot"
              />
              <div>
                <span className="inline-flex items-center gap-1 font-display text-lg font-bold text-[#F0EDE1]">
                  <span>FSOCIETY</span>
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#FF4D14]" />
                </span>
                <p className="mt-1 max-w-[22ch] text-xs text-[#A79F8F]">
                  Dresses built for the person who refuses to blend in.
                </p>
              </div>
            </div>
            <a
              href={storeMeta.instagramUrl}
              target="_blank"
              rel="noreferrer"
              data-cursor
              aria-label={`Instagram ${storeMeta.instagramHandle}`}
              className="mt-4 inline-flex items-center gap-2 rounded-[6px] border border-[rgba(240,237,225,0.2)] px-3 py-1.5 text-xs text-[#F0EDE1] transition-colors hover:border-[#FF4D14]"
            >
              <Instagram size={14} aria-hidden="true" />
              <span>{storeMeta.instagramHandle}</span>
            </a>
          </div>

          <div>
            <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#F0EDE1]">Shop</span>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link to="/shop" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  All products
                </Link>
              </li>
              <li>
                <Link to="/wishlist" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#F0EDE1]">Explore</span>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link to="/" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  About us
                </Link>
              </li>
              <li>
                <Link to="/contact" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Contact us
                </Link>
              </li>
              <li>
                <Link to="/reality" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Reality
                </Link>
              </li>
              <li>
                <Link to="/about#android-app" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Android App
                </Link>
              </li>
              <li>
                <Link to="/settings" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Preferences
                </Link>
              </li>
            </ul>
          </div>

          <div className="min-w-0">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#F0EDE1]">Contact</span>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <li>
                <a
                  href={`mailto:${storeMeta.contactEmail}`}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#A79F8F] transition-colors hover:text-[#F0EDE1]"
                >
                  <Mail size={13} className="shrink-0" aria-hidden="true" />
                  <span>{storeMeta.contactEmail}</span>
                </a>
              </li>
              <li>
                <a
                  href={storeMeta.phoneHref}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#A79F8F] transition-colors hover:text-[#F0EDE1]"
                >
                  <Phone size={13} className="shrink-0" aria-hidden="true" />
                  <span>{storeMeta.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={storeMeta.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="whitespace-nowrap text-[#A79F8F] transition-colors hover:text-[#F0EDE1]"
                >
                  WhatsApp support ↗
                </a>
              </li>
              <li className="pt-1 font-mono text-xs text-[#A79F8F]">
                13.08°N 80.27°E · 48h dispatch · 7-day returns
              </li>
              {dailyConcept ? (
                <li className="pt-1 font-mono text-xs">
                  <Link
                    to={`/reality/concepts/${dailyConcept.slug}`}
                    className="text-[#D9D2C2] underline decoration-[#FF4D14] underline-offset-4 hover:text-[#F0EDE1]"
                  >
                    Reality today: {dailyConcept.title} ↗
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>

          <div>
            <span className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#F0EDE1]">Legal</span>
            <ul className="mt-4 space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link to="/shipping" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" data-cursor className="text-[#A79F8F] transition-colors hover:text-[#F0EDE1]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ink-line)] pt-6 text-xs text-[#A79F8F]">
          <span>&copy;{" "}{new Date().getFullYear()}{" "}FSOCIETY. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <PaymentBadges compact />
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Back to top"
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#F0EDE1] transition-transform hover:scale-105"
            >
              <svg width={ringSize} height={ringSize} className="-rotate-90" aria-hidden="true">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="none"
                  stroke="rgba(240,237,225,0.2)"
                  strokeWidth={stroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="none"
                  stroke="#FF4D14"
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - scrollProgress)}
                />
              </svg>
              <ArrowUp size={14} className="absolute" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
