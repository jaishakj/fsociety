import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { InteractiveHeroMascot } from "@/components/mascot/InteractiveHeroMascot";
import { InteractiveRealityMascot } from "@/components/mascot/InteractiveRealityMascot";
import { Magnetic } from "@/components/interactions/Magnetic";
import { MotionNumber } from "@/components/motion/MotionNumber";
import { Button } from "@/components/ui/Button";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { toCleanSlug } from "@/lib/slugs";
import type { Product } from "@/types/product";

interface DepthStackHeroProps {
  eyebrow?: string;
  title: string;
  italicAccent?: string;
  subtitle: string;
  imageUrl: string;
  imageAlt?: string;
  specs?: { label: string; value: string }[];
  cta?: { label: string; to: string };
  secondaryCta?: { label: string; to: string };
  offerCode?: string;
  offerSummary?: string;
  featuredProduct?: Product | null;
}

/**
 * Paper-ground editorial hero (#F0EDE1) with Fraunces display headline + italic orange-deep accent,
 * large uncropped mascot (>= 320px desktop) + real featured product specimen frame,
 * and subtle scroll-linked parallax waiting cleanly until the intro overlay completes.
 */
export function DepthStackHero({
  eyebrow,
  title,
  italicAccent,
  subtitle,
  imageUrl,
  imageAlt,
  specs = [],
  cta,
  secondaryCta,
  offerCode,
  offerSummary,
  featuredProduct,
}: DepthStackHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const coarse = useCoarsePointer();
  const [copied, setCopied] = useState(false);
  const [introDone, setIntroDone] = useState(() =>
    typeof document === "undefined" ? true : document.documentElement.dataset.introDone === "1",
  );

  useEffect(() => {
    if (introDone) return;
    const onDone = () => setIntroDone(true);
    window.addEventListener("fsociety:intro-done", onDone, { once: true });
    // Safety fallback so hero never waits indefinitely
    const t = window.setTimeout(() => setIntroDone(true), 3600);
    return () => {
      window.removeEventListener("fsociety:intro-done", onDone);
      window.clearTimeout(t);
    };
  }, [introDone]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const travel = reduceMotion ? 0 : coarse ? 12 : 34;
  const copyY = useTransform(scrollYProgress, [0, 1], [0, travel * 0.55]);
  const mascotY = useTransform(scrollYProgress, [0, 1], [0, -travel * 0.45]);
  const ghostY = useTransform(scrollYProgress, [0, 1], [0, travel * 1.4]);

  const handleCopyOffer = async () => {
    if (!offerCode) return;
    try {
      await navigator.clipboard.writeText(offerCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const isHeroMascot = imageUrl === "/hero-model.png";
  const isRealityMascot = imageUrl === "/reality-hero.jpg";

  return (
    <section
      ref={sectionRef}
      className="surface-paper relative border-b border-[var(--fg-line)] py-6 sm:py-8 lg:py-10"
    >
      {/* Subtle oversized background specimen numeral drifting slower than foreground */}
      <motion.span
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: ghostY }}
        className="pointer-events-none absolute -top-2 right-4 hidden select-none font-display text-[10rem] font-semibold italic leading-none text-[var(--fg-line)]/65 lg:block will-change-transform"
      >
        {isRealityMascot ? "02" : "01"}
      </motion.span>

      <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
        {/* Left column: Fraunces sentence-case headline + italic accent, proof line, CTAs, stats */}
        <motion.div
          style={reduceMotion ? undefined : { y: copyY }}
          className="flex flex-col items-start will-change-transform"
        >
          {eyebrow ? (
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
              {eyebrow}
            </p>
          ) : null}

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={introDone || reduceMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.64, ease: [0.22, 1, 0.36, 1] }
            }
            className="mt-2 font-display text-[clamp(2.75rem,5.2vw,5rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-[var(--fg)]"
          >
            {title}{" "}
            {italicAccent ? (
              <em className="font-display-accent italic text-[var(--fg-accent)]">
                {italicAccent}
              </em>
            ) : null}
          </motion.h1>

          <p className="mt-3 max-w-[44ch] text-base leading-[1.55] text-[var(--fg-soft)]">
            {subtitle}
          </p>

          {(cta || secondaryCta) ? (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {cta ? (
                <Magnetic strength={5}>
                  <Link to={cta.to}>
                    <Button variant="heat" className="gap-1.5 rounded-[4px]">
                      <span>{cta.label}</span>
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </Button>
                  </Link>
                </Magnetic>
              ) : null}
              {secondaryCta ? (
                <Magnetic strength={4}>
                  <Link
                    to={secondaryCta.to}
                    className="inline-flex min-h-11 items-center rounded-[4px] border border-[var(--fg-line-strong)] bg-transparent px-5 text-sm font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--surface-well)]"
                  >
                    {secondaryCta.label}
                  </Link>
                </Magnetic>
              ) : null}
            </div>
          ) : null}

          {offerCode ? (
            <button
              type="button"
              onClick={handleCopyOffer}
              aria-label={`Copy promo code ${offerCode}`}
              className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-[4px] border border-[#FF4D14]/45 bg-[#FFE7DB] px-3 py-1.5 font-mono text-xs text-[#171512] transition-transform active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-[#B83107]">
                {copied ? (
                  <>
                    <Check size={12} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <span>{offerCode}</span>
                )}
              </span>
              {offerSummary ? <span className="text-[#3B372F]">{offerSummary}</span> : null}
            </button>
          ) : null}

          {specs.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--fg-line)] pt-4">
              {specs.map((spec) => {
                const numeric = /^\d+$/.test(spec.value) ? Number(spec.value) : null;
                return (
                  <div
                    key={spec.label}
                    className="flex items-baseline gap-1.5 font-mono text-xs text-[var(--fg-muted)]"
                  >
                    <span className="uppercase tracking-[0.1em]">{spec.label}</span>
                    <span className="relative text-sm font-semibold text-[var(--fg)] tabular-nums">
                      {numeric !== null ? (
                        <MotionNumber value={numeric} variant="count-up" grouping={false} />
                      ) : (
                        spec.value
                      )}
                      <motion.span
                        aria-hidden="true"
                        initial={reduceMotion ? false : { scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { duration: 0.56, delay: 0.18, ease: [0.22, 1, 0.36, 1] }
                        }
                        className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left bg-[#FF4D14]"
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </motion.div>

        {/* Right column: large uncropped mascot (>= 320px desktop) + real product specimen card */}
        {imageUrl ? (
          <motion.div
            style={reduceMotion ? undefined : { y: mascotY }}
            className={`relative grid items-end gap-4 will-change-transform ${
              featuredProduct?.images[0]?.url
                ? "grid-cols-1 sm:grid-cols-[1.2fr_0.8fr]"
                : "grid-cols-1 justify-items-center"
            }`}
          >
            <div className="relative mx-auto flex h-[300px] w-full max-w-[300px] items-center justify-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-3 sm:h-[360px] sm:max-w-[340px] lg:h-[420px] lg:max-w-[380px]">
              {isHeroMascot ? (
                <InteractiveHeroMascot title={title} />
              ) : isRealityMascot ? (
                <InteractiveRealityMascot title={title} />
              ) : (
                <img
                  src={imageUrl}
                  alt={imageAlt ?? title}
                  width={640}
                  height={853}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full select-none object-contain object-center"
                  draggable={false}
                />
              )}
            </div>

            {featuredProduct?.images[0]?.url ? (
              <Link
                to={`/product/${toCleanSlug(featuredProduct.slug || featuredProduct.name)}`}
                className="group hidden overflow-hidden rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-2 transition-colors hover:border-[var(--fg-line-strong)] sm:flex sm:flex-col"
              >
                <div className="aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-[var(--surface-well)]">
                  <img
                    src={featuredProduct.images[0].url}
                    alt={featuredProduct.name}
                    width={320}
                    height={426}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-2 font-mono text-[11px]">
                  <span className="text-[var(--fg-accent)]">No. 001</span>
                  <p className="mt-0.5 line-clamp-1 font-sans text-xs font-medium text-[var(--fg)]">
                    {featuredProduct.name}
                  </p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums text-[var(--fg)]">
                    ₹{Math.round(Number(featuredProduct.price)).toLocaleString("en-IN")}
                  </p>
                </div>
              </Link>
            ) : null}
          </motion.div>
        ) : null}
      </div>
    </section>
  );
}
