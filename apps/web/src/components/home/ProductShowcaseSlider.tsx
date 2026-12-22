import { motion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Link } from "react-router-dom";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { formatINR } from "@/lib/pricing";
import { toCleanSlug } from "@/lib/slugs";
import type { Product } from "@/types/product";

interface ProductShowcaseSliderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  products: Product[];
  href: string;
  linkLabel: string;
  ctaLabel?: string;
}

interface LayoutMetrics {
  viewportW: number;
  anchorX: number;
  activeW: number;
  inactiveW: number;
  cardH: number;
  gap: number;
}

const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;
const SLIDE_DURATION = 0.82;
const SWIPE_THRESHOLD_PX = 40;
const VISIBLE_OFFSETS = [-2, -1, 0, 1, 2, 3, 4] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapIndex(index: number, length: number): number {
  if (length === 0) return 0;
  return ((index % length) + length) % length;
}

function computeSlotX(offset: number, metrics: LayoutMetrics): number {
  const { anchorX, activeW, inactiveW, gap } = metrics;
  if (offset === 0) return anchorX;
  if (offset < 0) return anchorX + offset * (inactiveW + gap);
  return anchorX + activeW + gap + (offset - 1) * (inactiveW + gap);
}

function computeMetrics(viewportW: number, contentLeft: number, contentW: number): LayoutMetrics {
  const safeContentW = Math.max(260, contentW);
  if (viewportW >= 1024) {
    const activeW = Math.round(clamp(safeContentW * 0.49, 440, 560));
    const inactiveW = Math.round(activeW / 1.8);
    const cardH = Math.round(activeW / 1.38);
    return { viewportW, anchorX: contentLeft, activeW, inactiveW, cardH, gap: 18 };
  }
  if (viewportW >= 640) {
    const activeW = Math.round(clamp(safeContentW * 0.62, 340, 480));
    const inactiveW = Math.round(activeW / 1.72);
    const cardH = Math.round(activeW * 0.78);
    return { viewportW, anchorX: contentLeft, activeW, inactiveW, cardH, gap: 14 };
  }
  const activeW = Math.round(clamp(safeContentW * 0.82, 240, 340));
  const inactiveW = Math.round(activeW * 0.72);
  const cardH = Math.round(activeW * 1.16);
  return { viewportW, anchorX: contentLeft, activeW, inactiveW, cardH, gap: 12 };
}

function formatSnippet(product: Product): string {
  const price = formatINR(product.price);
  const raw = (product.description ?? "").replace(/\s+/g, " ").trim();
  if (!raw) {
    return `${formatCategoryLabel(product.category.name)} · ${price}`;
  }
  const shortened = raw.length > 96 ? `${raw.slice(0, 93).trimEnd()}…` : raw;
  return shortened;
}

export function ProductShowcaseSlider({
  eyebrow,
  title,
  subtitle,
  products,
  href,
  linkLabel,
  ctaLabel = "View piece",
}: ProductShowcaseSliderProps) {
  const reduceMotion = useReducedMotion();
  const headerRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; pointerId: number } | null>(null);
  const draggedRef = useRef(false);

  const [cursor, setCursor] = useState(0);
  const [metrics, setMetrics] = useState<LayoutMetrics>(() =>
    computeMetrics(
      typeof window === "undefined" ? 1280 : document.documentElement.clientWidth,
      64,
      1152,
    ),
  );

  const count = products.length;
  const canNavigate = count > 1;

  const measure = useCallback(() => {
    const viewportW = document.documentElement.clientWidth || window.innerWidth;
    const rect = headerRef.current?.getBoundingClientRect();
    const contentLeft = rect ? Math.round(rect.left) : 16;
    const contentW = rect ? Math.round(rect.width) : Math.max(280, viewportW - 32);
    setMetrics(computeMetrics(viewportW, contentLeft, contentW));
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (headerRef.current) observer.observe(headerRef.current);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const step = useCallback(
    (delta: number) => {
      if (!canNavigate || delta === 0) return;
      setCursor((current) => current + delta);
    },
    [canNavigate],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (!canNavigate) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
      }
    },
    [canNavigate, step],
  );

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!canNavigate || event.pointerType === "mouse") return;
      dragStartRef.current = { x: event.clientX, pointerId: event.pointerId };
      draggedRef.current = false;
    },
    [canNavigate],
  );

  const onPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const start = dragStartRef.current;
      dragStartRef.current = null;
      if (!start || start.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.x;
      if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
        draggedRef.current = true;
        step(dx < 0 ? 1 : -1);
      }
    },
    [step],
  );

  const visibleSlots = useMemo(() => {
    if (count === 0) return [];
    const offsets = count === 1 ? [0] : VISIBLE_OFFSETS;
    return offsets.map((offset) => {
      const virtualIndex = cursor + offset;
      const product = products[wrapIndex(virtualIndex, count)];
      return { virtualIndex, offset, product };
    });
  }, [count, cursor, products]);

  if (count === 0) return null;

  const activeProduct = products[wrapIndex(cursor, count)];
  const activeNumber = wrapIndex(cursor, count) + 1;
  const duration = reduceMotion ? 0.01 : SLIDE_DURATION;

  return (
    <section
      className="relative z-10 mt-20 focus-visible:outline-none"
      aria-roledescription="carousel"
      aria-label={title}
      onKeyDown={onKeyDown}
    >
      {/* Header aligned to main content column */}
      <div
        ref={headerRef}
        className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="max-w-xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
            {eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl text-[var(--color-paper)] sm:text-4xl">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-steel)]">
              {subtitle}
            </p>
          ) : null}
          <div className="mt-4 flex items-center justify-between gap-4 sm:justify-start">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={href}
                data-cursor
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 text-xs font-medium text-[var(--color-paper)] transition-colors hover:border-[var(--color-signal)]/60 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
              >
                {linkLabel}
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-steel)]">
                {String(activeNumber).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
            </div>

            {canNavigate ? (
              <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/12 bg-[var(--color-panel)]/90 p-1 backdrop-blur sm:hidden">
                <button
                  type="button"
                  data-cursor
                  onClick={() => step(-1)}
                  aria-label="Previous piece"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-paper)] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-cursor
                  onClick={() => step(1)}
                  aria-label="Next piece"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-paper)] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Compact Plasma-style prev/next controls */}
        {canNavigate ? (
          <div className="hidden items-center gap-2 self-end sm:flex">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[var(--color-panel)]/90 p-1 backdrop-blur">
              <button
                type="button"
                data-cursor
                onClick={() => step(-1)}
                aria-label="Previous piece"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-paper)] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                data-cursor
                onClick={() => step(1)}
                aria-label="Next piece"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-paper)] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Full-bleed edge-peeking horizontal track aligned with header left edge */}
      <div
        className="relative overflow-x-clip select-none"
        style={{
          width: `${metrics.viewportW}px`,
          marginLeft: `${-metrics.anchorX}px`,
          height: `${metrics.cardH}px`,
          touchAction: "pan-y",
        }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragStartRef.current = null;
        }}
      >
        <span className="sr-only" aria-live="polite">
          Showing {activeProduct.name}, item {activeNumber} of {count}
        </span>

        {visibleSlots.map(({ virtualIndex, offset, product }) => {
          const isActive = offset === 0;
          const x = computeSlotX(offset, metrics);
          const width = isActive ? metrics.activeW : metrics.inactiveW;
          const image = product.images[0]?.url;
          const productPath = `/product/${toCleanSlug(product.slug || product.name)}`;
          const categoryLabel = formatCategoryLabel(product.category.name);
          const priceLabel = formatINR(product.price);
          const snippet = formatSnippet(product);

          return (
            <motion.article
              key={virtualIndex}
              initial={false}
              animate={{
                x,
                width,
                opacity: Math.abs(offset) >= 4 ? 0 : 1,
              }}
              transition={{
                x: { duration, ease: SLIDE_EASE },
                width: { duration, ease: SLIDE_EASE },
                opacity: { duration: reduceMotion ? 0.01 : 0.35, ease: "easeOut" },
              }}
              style={{ height: `${metrics.cardH}px` }}
              className={`group absolute left-0 top-0 overflow-hidden rounded-2xl border bg-[var(--color-panel)] will-change-transform ${
                isActive
                  ? "z-20 border-white/20 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]"
                  : "z-10 cursor-pointer border-white/10 hover:border-white/25"
              }`}
              onClick={() => {
                if (draggedRef.current) {
                  draggedRef.current = false;
                  return;
                }
                if (!isActive) {
                  step(offset);
                }
              }}
            >
              {/* Full-bleed image fills container smoothly while card width morphs */}
              {image ? (
                <img
                  src={image}
                  alt={product.images[0]?.alt || product.name}
                  draggable={false}
                  loading={Math.abs(offset) <= 1 ? "eager" : "lazy"}
                  decoding="async"
                  className="pointer-events-none h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="h-full w-full bg-[var(--color-panel)]" />
              )}

              {/* Legibility scrims — subtle top + stronger bottom on active card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/70 via-black/25 to-transparent"
              />
              <motion.div
                aria-hidden="true"
                animate={{ opacity: isActive ? 1 : 0.85 }}
                transition={{ duration, ease: SLIDE_EASE }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-black/90 via-black/55 to-transparent"
              />

              {/* Top-left eyebrow mark (always crisp like deel. / Whop / stripe) */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-5 sm:p-6">
                <span
                  className={`font-display font-medium tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] transition-all duration-500 ${
                    isActive ? "text-lg sm:text-xl" : "text-sm sm:text-base"
                  }`}
                >
                  {categoryLabel}
                </span>
                {product.stock <= 0 ? (
                  <span className="rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/85 backdrop-blur">
                    Sold out
                  </span>
                ) : (
                  <span
                    className={`font-mono text-xs font-medium text-white/90 drop-shadow-sm transition-opacity duration-300 ${
                      isActive ? "opacity-0" : "opacity-100"
                    }`}
                  >
                    {priceLabel}
                  </span>
                )}
              </div>

              {/* Bottom editorial overlay — title sits at bottom on inactive cards and lifts smoothly as details unfold */}
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <h3
                  className={`font-display font-medium leading-tight tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? "line-clamp-2 text-lg sm:text-xl"
                      : "line-clamp-1 text-sm sm:text-base"
                  }`}
                >
                  {product.name}
                </h3>

                <div
                  aria-hidden={!isActive}
                  className={`grid transition-[grid-template-rows] ${
                    reduceMotion
                      ? "duration-75"
                      : "duration-[720ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  } ${isActive ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                >
                  <div className="overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={
                        isActive
                          ? { opacity: 1, y: 0, filter: "blur(0px)" }
                          : { opacity: 0, y: 8, filter: "blur(4px)" }
                      }
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : isActive
                            ? { duration: 0.5, delay: 0.1, ease: SLIDE_EASE }
                            : { duration: 0.2, ease: "easeOut" }
                      }
                      className={`pt-2 ${isActive ? "pointer-events-auto" : "pointer-events-none"}`}
                    >
                      <p className="line-clamp-2 max-w-[36ch] text-xs leading-relaxed text-white/80 sm:text-sm">
                        {snippet}
                      </p>
                      <div className="mt-4 flex items-center gap-3">
                        <Link
                          to={productPath}
                          state={{ productPreview: product }}
                          data-cursor
                          tabIndex={isActive ? 0 : -1}
                          onClick={(event) => {
                            if (!isActive) event.preventDefault();
                          }}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-4 text-xs font-medium text-white backdrop-blur transition-colors hover:border-[var(--color-signal)] hover:bg-[var(--color-signal)] hover:text-[var(--color-void)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
                        >
                          <span>{ctaLabel}</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                        <span className="font-mono text-xs text-white/75">{priceLabel}</span>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
