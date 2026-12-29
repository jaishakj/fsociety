import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { InteractiveHeroMascot } from "@/components/mascot/InteractiveHeroMascot";
import { InteractiveRealityMascot } from "@/components/mascot/InteractiveRealityMascot";
import { Magnetic } from "@/components/interactions/Magnetic";
import { MotionNumber } from "@/components/motion/MotionNumber";
import { MOTION_EASE } from "@/components/motion/motionTokens";
import { Button } from "@/components/ui/Button";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface DepthStackHeroProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt?: string;
  specs?: { label: string; value: string }[];
  cta?: { label: string; to: string };
  secondaryCta?: { label: string; to: string };
  offerCode?: string;
  offerSummary?: string;
}

/**
 * Compact above-the-fold two-column Ink hero sitting on the Paper Cream ground.
 * Includes subtle scroll parallax (headline vs mascot vs faint background index),
 * capped to stay fully visible & uncropped on desktop and mobile.
 */
export function DepthStackHero({
  eyebrow,
  title,
  subtitle,
  imageUrl,
  imageAlt,
  specs = [],
  cta,
  secondaryCta,
  offerCode,
  offerSummary,
}: DepthStackHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const coarse = useCoarsePointer();
  const [copied, setCopied] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  // Gentle differential travel: bg slowest, headline slight lift, mascot stays crisp & uncropped
  const travel = reduceMotion ? 0 : coarse ? 8 : 22;
  const copyY = useTransform(scrollYProgress, [0, 1], [0, travel * 0.65]);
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
  const words = title.split(/\s+/).filter(Boolean);

  return (
    <section
      ref={sectionRef}
      className="surface-ink hud-frame relative mt-3 overflow-hidden rounded-[6px] border border-[var(--ink-line)] px-5 py-6 sm:mt-5 sm:px-8 sm:py-8 lg:px-12 lg:py-9"
    >
      {/* Subtle oversized background specimen numeral drifting slower than foreground */}
      <motion.span
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: ghostY }}
        className="pointer-events-none absolute -bottom-8 left-6 hidden select-none font-display text-[11rem] font-bold leading-none tracking-[-0.05em] text-white/[0.03] lg:block will-change-transform"
      >
        {isRealityMascot ? "02" : "01"}
      </motion.span>

      <div className="relative z-10 grid grid-cols-1 items-center gap-5 sm:gap-7 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        {/* Left column: copy, CTAs, offer tag, specs */}
        <motion.div
          style={reduceMotion ? undefined : { y: copyY }}
          className="flex flex-col items-start will-change-transform"
        >
          {eyebrow ? (
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#FF4D14]">
              {eyebrow}
            </p>
          ) : null}

          <h1 className="mt-2 font-display text-[clamp(2.4rem,5.4vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.035em] text-[#F0EDE1]">
            {words.map((word, idx) => (
              <motion.span
                key={`${word}-${idx}`}
                initial={reduceMotion ? false : { opacity: 0.25, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.42, delay: idx * 0.07, ease: MOTION_EASE.outCubic }
                }
                className="mr-[0.22em] inline-block"
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0.3, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.36, delay: 0.12, ease: MOTION_EASE.outCubic }
            }
            className="mt-2.5 max-w-[42ch] text-sm leading-relaxed text-[#D9D2C2] sm:text-base"
          >
            {subtitle}
          </motion.p>

          {(cta || secondaryCta) ? (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {cta ? (
                <Magnetic strength={5}>
                  <Link to={cta.to}>
                    <Button variant="heat" className="gap-1.5">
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
                    className="inline-flex min-h-11 items-center rounded-[6px] border border-[rgba(240,237,225,0.28)] bg-transparent px-5 text-sm font-medium text-[#F0EDE1] transition-colors hover:border-[#F0EDE1] hover:bg-white/10"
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
              className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-[6px] border border-[#FF4D14]/45 bg-[#FFE7DB] px-3 py-1.5 font-mono text-xs text-[#171512] transition-transform active:scale-[0.98]"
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
            <div className="mt-5 flex flex-wrap gap-3 border-t border-[rgba(240,237,225,0.16)] pt-4">
              {specs.map((spec) => {
                const numeric = /^\d+$/.test(spec.value) ? Number(spec.value) : null;
                return (
                  <div
                    key={spec.label}
                    className="flex items-baseline gap-2 pr-3 font-mono text-xs text-[#A79F8F]"
                  >
                    <span className="uppercase tracking-[0.14em]">{spec.label}</span>
                    <span className="relative text-base font-semibold text-[#F0EDE1] tabular-nums">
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
                            : { duration: 0.52, delay: 0.22, ease: MOTION_EASE.outCubic }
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

        {/* Right column: mascot fully visible head-to-feet inside the hero */}
        {imageUrl ? (
          <motion.div
            style={reduceMotion ? undefined : { y: mascotY }}
            className="relative mx-auto flex h-[280px] w-full max-w-[260px] items-center justify-center sm:h-[340px] sm:max-w-[300px] lg:h-[min(460px,calc(100svh-14rem))] lg:max-w-[360px] will-change-transform"
          >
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
          </motion.div>
        ) : null}
      </div>
    </section>
  );
}
