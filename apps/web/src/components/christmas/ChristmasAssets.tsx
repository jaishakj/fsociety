import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { CHRISTMAS_OFFER } from "@/config/christmasTheme";

/**
 * Authored luxury 3D-shaded Santa cap SVG (no clip-art, no generated faces).
 * Includes soft contact shadow beneath brim so it sits naturally on glossy surfaces.
 * Uses `fluid` mode when anchored with percentage widths on mascot containers.
 */
export function SantaCap({
  className = "",
  size = 24,
  animated = false,
  fluid = false,
  droopLeft = false,
}: {
  className?: string;
  size?: number;
  animated?: boolean;
  fluid?: boolean;
  droopLeft?: boolean;
}) {
  return (
    <svg
      width={fluid ? "100%" : size}
      height={fluid ? undefined : Math.round(size * 0.78)}
      viewBox="0 0 96 74"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none block h-auto ${animated ? "xmas-cap-wobble" : ""} ${className}`}
    >
      <defs>
        <linearGradient id="xmas-velvet" x1="22" y1="10" x2="68" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0373E" />
          <stop offset="48%" stopColor="#C1272D" />
          <stop offset="100%" stopColor="#720F16" />
        </linearGradient>
        <linearGradient id="xmas-velvet-shadow" x1="60" y1="22" x2="80" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A1B22" />
          <stop offset="100%" stopColor="#5C0C12" />
        </linearGradient>
        <linearGradient id="xmas-fur" x1="16" y1="40" x2="72" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#FBF3E5" />
          <stop offset="100%" stopColor="#DFD2BE" />
        </linearGradient>
        <radialGradient id="xmas-contact-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1A0506" stopOpacity="0.46" />
          <stop offset="70%" stopColor="#1A0506" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1A0506" stopOpacity="0" />
        </radialGradient>
        <filter id="xmas-cap-shadow" x="-15%" y="-15%" width="140%" height="145%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#140405" floodOpacity="0.32" />
        </filter>
      </defs>

      <g transform={droopLeft ? "translate(96,0) scale(-1,1)" : undefined}>
        {/* Soft contact shadow directly under brim on head top */}
        <ellipse cx="44" cy="54.5" rx="31" ry="6.2" fill="url(#xmas-contact-shadow)" />

        <g filter="url(#xmas-cap-shadow)">
          {/* Main red velvet cone seated on head */}
          <path
            d="M17 47 C19 21, 36 8, 56 12 C69 14.5, 76 26, 78 44 C73 36, 67 34, 61 36 C63 40, 64 44, 64 47 Z"
            fill="url(#xmas-velvet)"
            stroke="#5C0C12"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          {/* Draped tail shading */}
          <path
            d="M61 15 C71 19, 77 30, 79 47 C74 44, 69 40, 65 34 C66 26, 64 20, 61 15 Z"
            fill="url(#xmas-velvet-shadow)"
            opacity="0.45"
          />
          {/* Soft studio top-left specular highlight */}
          <path
            d="M27 38 C30 22, 41 15, 55 17"
            stroke="#FFF8EC"
            strokeOpacity="0.32"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Plush rounded cream-white fur brim */}
          <rect
            x="12"
            y="41.5"
            width="57"
            height="14.5"
            rx="7.25"
            fill="url(#xmas-fur)"
            stroke="#D6C7B2"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          {/* Soft fur top sheen */}
          <path
            d="M20 45.5 H58"
            stroke="#FFFFFF"
            strokeOpacity="0.78"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Hanging pom-pom */}
          <circle
            cx="79"
            cy="49"
            r="8.5"
            fill="url(#xmas-fur)"
            stroke="#D6C7B2"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
        </g>
      </g>
    </svg>
  );
}

/** Fine-line geometric 6-point snowflake SVG. */
export function SnowflakeIcon({
  size = 14,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <line x1="12" y1="2.5" x2="12" y2="21.5" />
      <line x1="3.8" y1="7.2" x2="20.2" y2="16.8" />
      <line x1="20.2" y1="7.2" x2="3.8" y2="16.8" />
      <path d="M9.5 5.2 L12 7.2 L14.5 5.2" />
      <path d="M9.5 18.8 L12 16.8 L14.5 18.8" />
      <path d="M5.4 10.6 L8.1 9.7 L7.2 7" />
      <path d="M18.6 13.4 L15.9 14.3 L16.8 17" />
      <path d="M18.6 10.6 L15.9 9.7 L16.8 7" />
      <path d="M5.4 13.4 L8.1 14.3 L7.2 17" />
    </svg>
  );
}

/** Thin warm-gold horizontal divider with centered snowflake mark. */
export function ChristmasDivider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-3 ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D4A017]/55 to-[#D4A017]/80" />
      <SnowflakeIcon size={14} className="shrink-0 text-[#D4A017]" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D4A017]/55 to-[#D4A017]/80" />
    </div>
  );
}

/** Delicate single-strand warm string lights across the hero top edge. */
export function HeroStringLights() {
  const bulbs = [
    { x: 6, y: 12, d: 0 },
    { x: 16, y: 20, d: 0.6 },
    { x: 27, y: 14, d: 1.3 },
    { x: 38, y: 21, d: 0.3 },
    { x: 50, y: 13, d: 1.8 },
    { x: 62, y: 21, d: 0.9 },
    { x: 73, y: 14, d: 1.5 },
    { x: 84, y: 20, d: 0.2 },
    { x: 94, y: 12, d: 1.1 },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 overflow-hidden rounded-t-[28px] md:rounded-t-[32px]">
      <svg viewBox="0 0 1000 34" preserveAspectRatio="none" className="block h-8 w-full">
        <path
          d="M0,4 Q160,28 330,10 Q500,29 670,10 Q840,28 1000,4"
          fill="none"
          stroke="rgba(212,160,23,0.42)"
          strokeWidth="1.2"
        />
        {bulbs.map((b, i) => (
          <g key={i} className="xmas-bulb" style={{ animationDelay: `${b.d}s` }}>
            <circle cx={b.x * 10} cy={b.y} r="8" fill="rgba(255,214,132,0.18)" />
            <circle cx={b.x * 10} cy={b.y} r="2.8" fill={i % 3 === 1 ? "#FFE7B2" : "#FFF6E0"} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Authored hanging offer tag for the homepage hero.
 * Subtle gold-string swing, tap-to-copy promo code with "Copied!" feedback.
 */
export function ChristmasOfferTag({ className = "" }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CHRISTMAS_OFFER.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for older browsers/non-HTTPS contexts
      const input = document.createElement("input");
      input.value = CHRISTMAS_OFFER.code;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        input.remove();
      }
    }
  };

  return (
    <div className={`xmas-tag-swing inline-flex origin-top flex-col items-center ${className}`}>
      <span aria-hidden="true" className="h-5 w-px bg-gradient-to-b from-[#D4A017]/20 to-[#D4A017]" />
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy Christmas promo code ${CHRISTMAS_OFFER.code}`}
        className="group relative flex flex-col items-center rounded-xl border border-[#D4A017]/70 bg-gradient-to-b from-[#C1272D] to-[#6E111A] px-3.5 py-2 text-center shadow-[0_12px_30px_-10px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,248,236,0.28)] transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4A017]"
      >
        <span aria-hidden="true" className="mb-1 h-1.5 w-1.5 rounded-full border border-[#D4A017] bg-[#1a0507]" />
        <span className="font-mono text-[12px] font-medium uppercase tracking-[0.12em] text-[#FFF8EC]">
          Christmas Edit
        </span>
        <span className="mt-0.5 text-sm font-semibold text-[#FFE08A]">
          ₹{CHRISTMAS_OFFER.discountINR} OFF · ₹{CHRISTMAS_OFFER.minOrderINR}+
        </span>
        <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#FFF8EC]/25 bg-black/30 px-2 py-0.5 font-mono text-xs font-medium text-[#FFF8EC]">
          {copied ? (
            <>
              <Check size={12} className="text-[#FFE08A]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <span>{CHRISTMAS_OFFER.code}</span>
              <Copy size={11} className="opacity-80 group-hover:opacity-100" aria-hidden="true" />
            </>
          )}
        </span>
      </button>
    </div>
  );
}

/** Slim Shop-page Christmas offer strip with copy-code button. */
export function ChristmasOfferStrip() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CHRISTMAS_OFFER.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Christmas offer"
      className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4A017]/45 bg-gradient-to-r from-[#5E0F18] via-[#8E1B22] to-[#5E0F18] px-4 py-2.5 text-xs text-[#FFF8EC] shadow-[inset_0_1px_0_rgba(255,248,236,0.16)]"
    >
      <p className="inline-flex flex-wrap items-center gap-2 font-medium">
        <SnowflakeIcon size={13} className="shrink-0 text-[#D4A017]" />
        <span>
          Christmas Edit: <strong className="text-[#FFE08A]">₹{CHRISTMAS_OFFER.discountINR} off ₹{CHRISTMAS_OFFER.minOrderINR}+</strong> · Free shipping over ₹1,999 · COD available
        </span>
      </p>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#D4A017]/60 bg-black/30 px-3 font-mono text-xs font-medium text-[#FFF8EC] transition-colors hover:bg-black/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4A017]"
      >
        {copied ? (
          <>
            <Check size={12} className="text-[#FFE08A]" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <span>{CHRISTMAS_OFFER.code}</span>
            <Copy size={11} aria-hidden="true" />
          </>
        )}
      </button>
    </div>
  );
}
