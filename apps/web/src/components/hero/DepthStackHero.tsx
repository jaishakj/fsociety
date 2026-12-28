import { ArrowUpRight, Check } from "lucide-react";
import { Link } from "react-router-dom";

import { InteractiveHeroMascot } from "@/components/mascot/InteractiveHeroMascot";
import { InteractiveRealityMascot } from "@/components/mascot/InteractiveRealityMascot";
import { MotionNumber } from "@/components/motion/MotionNumber";
import { Button } from "@/components/ui/Button";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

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

  useEffect(() => {
    const container = containerRef.current;
    const image = imageRef.current;
    const text = textRef.current;
    if (!container || !image || !text) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const intro = gsap.timeline();
    intro.fromTo(text, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" });
    gsap.fromTo(
      image,
      { opacity: 0, y: 40, scale: 0.98 },
      { opacity: 1, y: 0, scale: 1, duration: 1, ease: "power3.out", delay: 0.1 },
    );

    const touchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    if (touchDevice) {
      const float = gsap.to(image, {
        y: -6,
        duration: 3.2,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: 1.1,
      });
      return () => {
        intro.kill();
        float.kill();
        gsap.killTweensOf(image);
      };
    }

    function onMove(e: MouseEvent) {
      const rect = container!.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      gsap.to(image, { rotateY: px * 6, rotateX: -py * 6, duration: 0.6, ease: "power3.out" });
      gsap.to(text, { x: px * -12, duration: 0.8, ease: "power3.out" });
    }

    function onLeave() {
      gsap.to(image, { rotateY: 0, rotateX: 0, duration: 0.6, ease: "power3.out" });
      gsap.to(text, { x: 0, duration: 0.8, ease: "power3.out" });
    }

    container.addEventListener("mousemove", onMove);
    container.addEventListener("mouseleave", onLeave);
    return () => {
      container.removeEventListener("mousemove", onMove);
      container.removeEventListener("mouseleave", onLeave);
      intro.kill();
      gsap.killTweensOf([image, text]);
    };
  }, []);

  const isHeroMascot = imageUrl === "/hero-model.png";
  const isRealityMascot = imageUrl === "/reality-hero.jpg";
  const isMascotHero = isHeroMascot || isRealityMascot;

  return (
    <section
      ref={containerRef}
      className={`section-ink hud-frame relative mt-4 ${isMascotHero ? "md:py-24 " : "overflow-hidden md:py-20 "}rounded-[6px] border border-[var(--ink-line)] px-5 py-8 sm:mt-6 sm:px-8 sm:py-10 md:px-14`}
      style={{ perspective: "1000px" }}
    >
      <div
        ref={textRef}
        aria-hidden="true"
        className="font-display pointer-events-none absolute inset-x-8 bottom-3 hidden select-none truncate text-left text-[4.5vw] leading-none text-white/[0.025] lg:block"
      >
        {title}
      </div>

      <div className="relative z-10 flex flex-col items-start gap-5 sm:gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-md">
          <h1 className="font-display text-4xl text-[var(--color-paper)] sm:text-5xl md:text-6xl">{title}</h1>
          {eyebrow ? <p className="mt-2 text-xs text-[var(--color-steel)] sm:text-sm">{eyebrow}</p> : null}
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-[var(--color-steel)] sm:text-base md:mt-4">{subtitle}</p>
          {(cta || secondaryCta) ? (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {cta ? (
                <Link to={cta.to} data-cursor>
                  <Button variant="heat" className="gap-2">
                    <span>{cta.label}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Button>
                </Link>
              ) : null}
              {secondaryCta ? (
                <Link
                  to={secondaryCta.to}
                  data-cursor
                  className="inline-flex min-h-11 items-center rounded-[6px] border border-white/25 px-5 text-sm font-medium text-[var(--color-paper)] transition-colors hover:border-[#F0EDE1] hover:bg-white/10"
                >
                  {secondaryCta.label}
                </Link>
              ) : null}
            </div>
          ) : null}
          {offerCode ? (
            <button
              type="button"
              onClick={handleCopyOffer}
              aria-label={`Copy promo code ${offerCode}`}
              className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-[6px] border border-[var(--orange)]/45 bg-[#2B1810] px-3 py-1.5 font-mono text-xs text-[#F0EDE1] transition-transform hover:scale-[1.01] active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--orange)]">
                {copied ? (
                  <>
                    <Check size={12} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <span>{offerCode}</span>
                )}
              </span>
              {offerSummary ? <span className="text-[#D9D2C2]">{offerSummary}</span> : null}
            </button>
          ) : null}
        </div>
      </div>

      {imageUrl ? (
        <div
          ref={imageRef}
          className={
            isRealityMascot
              ? "relative z-10 mx-auto mt-12 flex w-full max-w-[14rem] items-end justify-center sm:mt-12 sm:max-w-[15rem] lg:absolute lg:bottom-3 lg:right-12 lg:top-10 lg:mx-0 lg:mt-0 lg:w-[195px] xl:right-16 xl:w-[215px]"
              : isHeroMascot
                ? "relative z-10 mx-auto mt-10 flex w-full max-w-[18rem] items-end justify-center sm:mt-12 sm:max-w-sm lg:absolute lg:bottom-3 lg:right-10 lg:top-8 lg:mx-0 lg:mt-0 lg:w-[265px] xl:right-16 xl:w-[290px]"
                : "relative z-10 mx-auto mt-5 flex w-full max-w-[18rem] items-end justify-center sm:mt-7 sm:max-w-sm lg:absolute lg:bottom-4 lg:right-10 lg:top-4 lg:mx-0 lg:mt-0 lg:w-auto lg:max-w-[340px] xl:right-14"
          }
          style={{ transformStyle: "preserve-3d" }}
        >
          {imageUrl === "/hero-model.png" ? (
            <InteractiveHeroMascot title={title} />
          ) : imageUrl === "/reality-hero.jpg" ? (
            <InteractiveRealityMascot title={title} />
          ) : (
            <div className="relative flex aspect-[3/4] max-h-full w-full items-center justify-center overflow-hidden rounded-2xl md:h-full md:w-auto">
              <img
                src={imageUrl}
                alt={imageAlt ?? title}
                width={640}
                height={853}
                {...({ fetchpriority: "high" } as Record<string, string>)}
                loading="eager"
                decoding="async"
                className="max-h-full w-full select-none object-contain object-center drop-shadow-[0_20px_32px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:scale-[1.02]"
                draggable={false}
              />
            </div>
          )}
        </div>
      ) : null}

      {specs.length > 0 ? (
        <div className="relative z-10 mt-5 flex flex-wrap gap-2 sm:mt-8 sm:gap-3">
          {specs.map((spec) => {
            const numeric = /^\d+$/.test(spec.value) ? Number(spec.value) : null;
            return (
              <span
                key={spec.label}
                className="rounded-[6px] border border-white/15 bg-black/35 px-3 py-1 font-mono text-xs text-[#A79F8F]"
              >
                {spec.label}:{" "}
                <span className="border-b border-[var(--orange)] pb-[1px] font-medium text-[#F0EDE1]">
                  {numeric !== null ? (
                    <MotionNumber value={numeric} variant="count-up" grouping={false} />
                  ) : (
                    spec.value
                  )}
                </span>
              </span>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
