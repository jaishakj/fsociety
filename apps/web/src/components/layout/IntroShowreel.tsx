import gsap from "gsap";
import { useEffect, useRef, useState } from "react";

const INTRO_SEEN_KEY = "fsociety-luxury-intro-seen";

function shouldShowIntro() {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }

  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== "1";
  } catch {
    return false;
  }
}

export function IntroShowreel() {
  const [visible, setVisible] = useState(shouldShowIntro);
  const [percent, setPercent] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);
  const centerContentRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (!visible || !rootRef.current) return;

    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // storage unavailable in private browsing modes
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const root = rootRef.current;
    const topCurtain = topCurtainRef.current;
    const bottomCurtain = bottomCurtainRef.current;
    const centerContent = centerContentRef.current;
    const progressLine = progressLineRef.current;

    const tl = gsap.timeline({
      onComplete: () => {
        setVisible(false);
        document.body.style.overflow = previousOverflow;
      },
    });
    timelineRef.current = tl;

    // Counter object for fast, fluid numeric tweening (0 -> 100)
    const counter = { val: 0 };

    // 1. Initial State: Fade in Center Content gracefully
    tl.fromTo(
      centerContent,
      { autoAlpha: 0, y: 16, scale: 0.98 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.35, ease: "power3.out" },
      0.05
    );

    // 2. Animate counter & progress bar simultaneously (0.1s to 0.88s)
    tl.to(
      counter,
      {
        val: 100,
        duration: 0.78,
        ease: "power2.inOut",
        onUpdate: () => {
          setPercent(Math.round(counter.val));
        },
      },
      0.1
    );

    if (progressLine) {
      tl.fromTo(
        progressLine,
        { scaleX: 0, transformOrigin: "left center" },
        { scaleX: 1, duration: 0.78, ease: "power2.inOut" },
        0.1
      );
    }

    // 3. Subtle wordmark lift at 100%
    tl.to(
      centerContent,
      {
        autoAlpha: 0,
        y: -12,
        scale: 0.97,
        duration: 0.25,
        ease: "power2.in",
      },
      0.92
    );

    // 4. Split Silk Curtain Reveal (0.95s to 1.35s)
    if (topCurtain && bottomCurtain) {
      tl.to(
        topCurtain,
        {
          yPercent: -100,
          duration: 0.42,
          ease: "power4.inOut",
        },
        0.95
      );
      tl.to(
        bottomCurtain,
        {
          yPercent: 100,
          duration: 0.42,
          ease: "power4.inOut",
        },
        0.95
      );
    }

    // 5. Root overlay fades out
    tl.to(
      root,
      {
        autoAlpha: 0,
        duration: 0.15,
        ease: "power2.out",
      },
      1.25
    );

    // Skip handler on keypress
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      tl.kill();
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  const dismiss = () => {
    if (timelineRef.current) {
      timelineRef.current.kill();
    }
    document.body.style.overflow = "";
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[1200] flex items-center justify-center overflow-hidden select-none cursor-pointer"
      onClick={dismiss}
      role="dialog"
      aria-modal="true"
      aria-label="FSOCIETY Fashion House Entrance"
    >
      {/* Top Split Silk Curtain */}
      <div
        ref={topCurtainRef}
        className="absolute inset-x-0 top-0 h-1/2 bg-[#09090b] border-b border-white/[0.04] shadow-[0_10px_30px_rgba(0,0,0,0.8)]"
        style={{ willChange: "transform" }}
      >
        {/* Subtle Luxury Radial Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(255,46,67,0.06),transparent_60%)]" />
      </div>

      {/* Bottom Split Silk Curtain */}
      <div
        ref={bottomCurtainRef}
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[#09090b] border-t border-white/[0.04] shadow-[0_-10px_30px_rgba(0,0,0,0.8)]"
        style={{ willChange: "transform" }}
      >
        {/* Subtle Luxury Radial Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(230,200,162,0.05),transparent_60%)]" />
      </div>

      {/* Center High-Fashion Brand Stage */}
      <div
        ref={centerContentRef}
        className="relative z-10 flex flex-col items-center justify-center text-center px-6 max-w-lg w-full pointer-events-none"
      >
        {/* Editorial Eyebrow */}
        <div className="flex items-center gap-2 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-signal)] shadow-[0_0_8px_var(--color-signal)] animate-pulse" />
          <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-[var(--color-steel)]">
            AUTUMN / WINTER 2026 • ATELIER
          </span>
        </div>

        {/* Brand Monogram Icon */}
        <div className="relative mb-5 flex items-center justify-center">
          <img
            src="/favicon.svg"
            alt=""
            className="w-10 h-10 drop-shadow-[0_0_16px_rgba(255,46,67,0.4)]"
          />
        </div>

        {/* High-Fashion Wordmark */}
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[0.22em] text-[var(--color-paper)] uppercase pl-[0.22em] leading-none mb-2">
          FSOCIETY
        </h1>

        {/* Subtitle */}
        <p className="font-mono text-[10px] sm:text-xs tracking-[0.26em] uppercase text-white/50 pl-[0.26em] mb-7">
          HAUTE COUTURE & READY-TO-WEAR
        </p>

        {/* Luxury Hairline Progress Tracker */}
        <div className="w-48 sm:w-60 h-[1.5px] bg-white/10 relative overflow-hidden rounded-full mb-3">
          <div
            ref={progressLineRef}
            className="absolute inset-0 bg-gradient-to-r from-[var(--color-signal)] via-[#e6c8a2] to-[var(--color-paper)] shadow-[0_0_10px_rgba(255,46,67,0.8)]"
          />
        </div>

        {/* Chic Tabular Numerical Counter */}
        <div className="flex items-center justify-between w-48 sm:w-60 font-mono text-[11px] text-[var(--color-steel)]">
          <span className="tracking-[0.15em]">PARIS • TOKYO</span>
          <span className="tabular-nums font-medium text-white/90 tracking-wider">
            {String(percent).padStart(2, "0")}%
          </span>
        </div>
      </div>

      {/* Discreet Luxury Skip Pill (Bottom Right) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        data-cursor
        className="absolute bottom-6 right-6 z-20 font-mono text-[10px] tracking-[0.2em] uppercase text-white/40 hover:text-white px-3 py-1.5 rounded-full border border-white/10 hover:border-white/30 hover:bg-white/5 transition-all duration-200"
      >
        Skip ↗
      </button>
    </div>
  );
}
