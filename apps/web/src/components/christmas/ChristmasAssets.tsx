import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { CHRISTMAS_OFFER } from "@/config/christmasTheme";

/**
 * Authored luxury Santa cap SVG (no clip-art, no generated faces).
 * Soft sculpted velvet cone, plush cream trim, subtle shadow, gentle pom.
 */
export function SantaCap({
  className = "",
  size = 24,
  animated = false,
}: {
  className?: string;
  size?: number;
  animated?: boolean;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 64 50"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${animated ? "xmas-cap-wobble" : ""} ${className}`}
    >
      <defs>
        <linearGradient id="xmas-velvet" x1="12" y1="8" x2="46" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D93239" />
          <stop offset="55%" stopColor="#C1272D" />
          <stop offset="100%" stopColor="#7C1118" />
        </linearGradient>
        <linearGradient id="xmas-fur" x1="8" y1="32" x2="48" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#EDE2D0" />
        </linearGradient>
        <filter id="xmas-cap-shadow" x="-15%" y="-15%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000000" floodOpacity="0.32" />
        </filter>
      </defs>
      <g filter="url(#xmas-cap-shadow)">
        {/* Folded red velvet cone */}
        <path
          d="M11 35 C12 17, 25 6, 40 10 C48 12, 53 19, 55 28 C51 24, 46 23, 41 25 C43 29, 44 33, 44 35 Z"
          fill="url(#xmas-velvet)"
        />
        {/* Subtle fold crease highlight */}
        <path
          d="M18 30 C21 18, 30 12, 41 14"
          stroke="#FFF8EC"
          strokeOpacity="0.24"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Plush cream fur brim */}
        <rect x="6" y="31" width="42" height="12" rx="6" fill="url(#xmas-fur)" />
        {/* Soft highlight on brim */}
        <path
          d="M12 34.5 H41"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Pom-pom */}
        <circle cx="55.5" cy="29.5" r="5.5" fill="url(#xmas-fur)" />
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
