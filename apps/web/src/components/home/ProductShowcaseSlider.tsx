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
  normalW: number;
  activeW: number;
  cardH: number;
  gap: number;
}

interface CardRefs {
  root: HTMLElement | null;
  img: HTMLImageElement | null;
  bottomScrim: HTMLDivElement | null;
  topPrice: HTMLSpanElement | null;
  title: HTMLHeadingElement | null;
  details: HTMLDivElement | null;
  detailsInner: HTMLDivElement | null;
  cta: HTMLAnchorElement | null;
}

const WINDOW_LEFT = -3;
const WINDOW_RIGHT = 5;
const EDGE_ZONE_RATIO = 0.28; // Left 28% and right 28% trigger smooth drift; middle 44% is calm dead-zone
const MAX_EDGE_SPEED = 1.45; // Max cards per second at the very outer edge
const SWIPE_THRESHOLD_PX = 40;
const EPSILON = 0.0008;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapIndex(index: number, length: number): number {
  if (length === 0) return 0;
  return ((index % length) + length) % length;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function computeMetrics(viewportW: number, contentLeft: number, contentW: number): LayoutMetrics {
  const safeContentW = Math.max(260, contentW);
  if (viewportW >= 1024) {
    const normalW = Math.round(clamp(safeContentW * 0.27, 250, 310));
    const activeW = Math.round(normalW * 1.62); // Elaborated active vs balanced normal ratio
    const cardH = Math.round(normalW * 1.26);
    return { viewportW, anchorX: contentLeft, normalW, activeW, cardH, gap: 18 };
  }
  if (viewportW >= 640) {
    const normalW = Math.round(clamp(safeContentW * 0.36, 220, 275));
    const activeW = Math.round(normalW * 1.56);
    const cardH = Math.round(normalW * 1.28);
    return { viewportW, anchorX: contentLeft, normalW, activeW, cardH, gap: 14 };
  }
  const activeW = Math.round(clamp(safeContentW * 0.82, 240, 340));
  const normalW = Math.round(activeW * 0.72);
  const cardH = Math.round(activeW * 1.16);
  return { viewportW, anchorX: contentLeft, normalW, activeW, cardH, gap: 12 };
}

function formatSnippet(product: Product): string {
  const price = formatINR(product.price);
  const raw = (product.description ?? "").replace(/\s+/g, " ").trim();
  if (!raw) {
    return `${formatCategoryLabel(product.category.name)} · ${price}`;
  }
  return raw.length > 96 ? `${raw.slice(0, 93).trimEnd()}…` : raw;
}

function canUseHoverPointer(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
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
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefsMap = useRef<Map<number, CardRefs>>(new Map());

  // Mutable animation engine state — zero React re-renders per frame
  const trackPosRef = useRef(0);
  const targetPosRef = useRef<number | null>(null);
  const edgeVelRef = useRef(0);
  const pointerInsideRef = useRef(false);
  const pointerClientXRef = useRef<number | null>(null);
  const pointerNXRef = useRef(0.5);
  const hoveredVirtualRef = useRef<number | null>(null);
  const expansionMapRef = useRef<Map<number, number>>(new Map());
  const lastFrameRectsRef = useRef<Array<{ vIdx: number; left: number; right: number }>>([]);
  const rafIdRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  const dragStartRef = useRef<{ x: number; pointerId: number } | null>(null);
  const draggedRef = useRef(false);
  const lastRenderedBaseRef = useRef(0);
  const lastReportedActiveRef = useRef(0);
  const lastEdgeDirRef = useRef<-1 | 0 | 1>(0);

  // Low-frequency React state for virtual window mounts & counter display only
  const [windowBase, setWindowBase] = useState(0);
  const [activeDisplayIndex, setActiveDisplayIndex] = useState(0);
  const [edgeDir, setEdgeDir] = useState<-1 | 0 | 1>(0);
  const [metrics, setMetrics] = useState<LayoutMetrics>(() =>
    computeMetrics(
      typeof window === "undefined" ? 1280 : document.documentElement.clientWidth,
      64,
      1152,
    ),
  );

  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const count = products.length;
  const canNavigate = count > 1;
  const canNavigateRef = useRef(canNavigate);
  canNavigateRef.current = canNavigate;
  const countRef = useRef(count);
  countRef.current = count;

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

  // Apply continuous layout, width morphing, image parallax & detail reveal directly to DOM
  const applyFrame = useCallback(() => {
    const m = metricsRef.current;
    const total = countRef.current;
    if (total === 0) return;

    const base = Math.floor(trackPosRef.current);
    const frac = trackPosRef.current - base;
    const stepW = m.normalW + m.gap;
    const extraW = m.activeW - m.normalW;

    const indices: number[] = [];
    if (total === 1) {
      indices.push(0);
    } else {
      for (let off = WINDOW_LEFT; off <= WINDOW_RIGHT; off += 1) {
        indices.push(base + off);
      }
    }

    // Start card positions relative to the track anchor so scrolling glides continuously
    // with zero jump while expanding cards breathe outward cleanly
    const startX = m.anchorX + WINDOW_LEFT * stepW - frac * stepW;
    let cursorX = total === 1 ? m.anchorX : startX;
    const rects: Array<{ vIdx: number; left: number; right: number }> = [];

    // Also shift slightly left by accumulated expansion of cards strictly left of base
    // so the anchor card stays nicely aligned on the section's left edge
    let leftExpansionShift = 0;
    if (total > 1) {
      for (const vIdx of indices) {
        if (vIdx < base) {
          leftExpansionShift += extraW * (expansionMapRef.current.get(vIdx) ?? 0);
        }
      }
    }
    cursorX -= leftExpansionShift;

    for (const vIdx of indices) {
      const e = clamp(expansionMapRef.current.get(vIdx) ?? 0, 0, 1);
      const width = m.normalW + extraW * e;
      const left = cursorX;
      const right = left + width;
      rects.push({ vIdx, left, right });
      cursorX = right + m.gap;

      const refs = cardRefsMap.current.get(vIdx);
      if (!refs?.root) continue;

      const offscreen = right < -m.activeW || left > m.viewportW + m.activeW;
      refs.root.style.transform = `translate3d(${left.toFixed(2)}px, 0, 0)`;
      refs.root.style.width = `${width.toFixed(2)}px`;
      refs.root.style.height = `${m.cardH}px`;
      refs.root.style.opacity = offscreen ? "0" : "1";
      refs.root.style.zIndex = e > 0.35 ? "20" : "10";

      // Refined border & depth elevation driven smoothly by expansion
      const borderAlpha = 0.1 + 0.18 * e;
      refs.root.style.borderColor = `rgba(255, 255, 255, ${borderAlpha.toFixed(3)})`;
      refs.root.style.boxShadow =
        e > 0.04
          ? `0 ${Math.round(14 + 14 * e)}px ${Math.round(32 + 30 * e)}px -18px rgba(0, 0, 0, ${(0.45 + 0.4 * e).toFixed(2)})`
          : "none";

      // Subtle continuous image zoom + soft horizontal parallax as card glides across viewport
      if (refs.img) {
        const cardCenter = (left + right) * 0.5;
        const normFromCenter = clamp((cardCenter - m.viewportW * 0.5) / m.viewportW, -0.8, 0.8);
        const scale = 1.015 + 0.045 * e;
        const parallaxX = -normFromCenter * 10;
        refs.img.style.transform = `translate3d(${parallaxX.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;
      }

      if (refs.bottomScrim) {
        refs.bottomScrim.style.opacity = (0.78 + 0.22 * e).toFixed(3);
      }

      // Smoothly crossfade overlay details locked mathematically to card expansion
      const detailP = smoothstep(0.2, 0.86, e);
      if (refs.topPrice) {
        refs.topPrice.style.opacity = (1 - detailP).toFixed(3);
      }
      if (refs.title) {
        const titleScale = 1 + 0.1 * e;
        refs.title.style.transform = `scale(${titleScale.toFixed(4)})`;
      }
      if (refs.details) {
        refs.details.style.maxHeight = `${(detailP * 116).toFixed(1)}px`;
      }
      if (refs.detailsInner) {
        const liftY = (1 - detailP) * 10;
        const blurPx = (1 - detailP) * 3.5;
        refs.detailsInner.style.opacity = detailP.toFixed(3);
        refs.detailsInner.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0)`;
        refs.detailsInner.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
        refs.detailsInner.style.pointerEvents = detailP > 0.55 ? "auto" : "none";
      }
      if (refs.cta) {
        refs.cta.tabIndex = detailP > 0.55 ? 0 : -1;
      }
    }

    lastFrameRectsRef.current = rects;
  }, []);

  const tick = useCallback(
    (now: number) => {
      const prevTs = lastTsRef.current || now;
      const dt = clamp((now - prevTs) / 1000, 0.001, 0.05);
      lastTsRef.current = now;

      const total = countRef.current;
      const reduce = reduceMotionRef.current;
      const allowHover = canUseHoverPointer() && !reduce;

      let keepRunning = false;

      // 1) Compute edge scroll velocity when pointer is near left/right edge
      let targetVel = 0;
      let nextEdgeDir: -1 | 0 | 1 = 0;
      if (canNavigateRef.current && allowHover && pointerInsideRef.current) {
        const nx = pointerNXRef.current;
        if (nx < EDGE_ZONE_RATIO) {
          const intensity = clamp((EDGE_ZONE_RATIO - nx) / EDGE_ZONE_RATIO, 0, 1);
          targetVel = -Math.pow(intensity, 1.65) * MAX_EDGE_SPEED;
          nextEdgeDir = -1;
        } else if (nx > 1 - EDGE_ZONE_RATIO) {
          const intensity = clamp((nx - (1 - EDGE_ZONE_RATIO)) / EDGE_ZONE_RATIO, 0, 1);
          targetVel = Math.pow(intensity, 1.65) * MAX_EDGE_SPEED;
          nextEdgeDir = 1;
        }
      }

      if (nextEdgeDir !== lastEdgeDirRef.current) {
        lastEdgeDirRef.current = nextEdgeDir;
        setEdgeDir(nextEdgeDir);
      }

      const velSmooth = targetVel !== 0 ? 5.8 : 4.2;
      const velAlpha = reduce ? 1 : 1 - Math.exp(-velSmooth * dt);
      edgeVelRef.current += (targetVel - edgeVelRef.current) * velAlpha;

      if (Math.abs(edgeVelRef.current) > EPSILON) {
        // Active edge drift cancels any discrete snap target
        targetPosRef.current = null;
        trackPosRef.current += edgeVelRef.current * dt;
        keepRunning = true;
      } else {
        edgeVelRef.current = 0;
      }

      // 2) Smooth snap when clicking arrows, keyboard, or inactive card (or settling after drift)
      if (targetPosRef.current !== null) {
        const diff = targetPosRef.current - trackPosRef.current;
        if (reduce || Math.abs(diff) < 0.002) {
          trackPosRef.current = targetPosRef.current;
          targetPosRef.current = null;
        } else {
          const posAlpha = 1 - Math.exp(-6.4 * dt);
          trackPosRef.current += diff * posAlpha;
          keepRunning = true;
        }
      }

      // 3) Hit-test which card is physically under the cursor (works seamlessly during edge scroll!)
      if (allowHover && pointerInsideRef.current && pointerClientXRef.current !== null) {
        const x = pointerClientXRef.current;
        let hit: number | null = null;
        for (const r of lastFrameRectsRef.current) {
          if (x >= r.left - 4 && x <= r.right + 4) {
            hit = r.vIdx;
            break;
          }
        }
        if (hit !== null) {
          hoveredVirtualRef.current = hit;
        }
      }

      // 4) Sync React virtual window when track crosses an integer boundary
      const base = Math.floor(trackPosRef.current);
      if (base !== lastRenderedBaseRef.current) {
        lastRenderedBaseRef.current = base;
        setWindowBase(base);

        // Prune very old expansion & ref entries so maps never grow unboundedly
        for (const key of expansionMapRef.current.keys()) {
          if (key < base + WINDOW_LEFT - 2 || key > base + WINDOW_RIGHT + 2) {
            expansionMapRef.current.delete(key);
            cardRefsMap.current.delete(key);
          }
        }
      }

      // 5) Decide which single card should be elaborated:
      //    hovered card when pointer is inside the strip, otherwise nearest anchor card
      const focusedVIdx =
        allowHover && pointerInsideRef.current && hoveredVirtualRef.current !== null
          ? hoveredVirtualRef.current
          : targetPosRef.current !== null
            ? Math.round(targetPosRef.current)
            : Math.round(trackPosRef.current);

      const reportedWrapped = wrapIndex(focusedVIdx, total);
      if (reportedWrapped !== lastReportedActiveRef.current) {
        lastReportedActiveRef.current = reportedWrapped;
        setActiveDisplayIndex(reportedWrapped);
      }

      // 6) Smoothly animate each card's expansion proportion independently (no snapping!)
      const expAlpha = reduce ? 1 : 1 - Math.exp(-8.2 * dt);
      for (let off = WINDOW_LEFT; off <= WINDOW_RIGHT; off += 1) {
        const vIdx = base + off;
        const targetE = vIdx === focusedVIdx ? 1 : 0;
        const currentE = expansionMapRef.current.get(vIdx) ?? (vIdx === 0 ? 1 : 0);
        const nextE = currentE + (targetE - currentE) * expAlpha;
        if (Math.abs(targetE - nextE) > EPSILON) {
          expansionMapRef.current.set(vIdx, nextE);
          keepRunning = true;
        } else {
          expansionMapRef.current.set(vIdx, targetE);
        }
      }

      applyFrame();

      if (keepRunning) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
        lastTsRef.current = 0;
      }
    },
    [applyFrame],
  );

  const ensureRunning = useCallback(() => {
    if (rafIdRef.current !== null) return;
    lastTsRef.current = performance.now();
    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      measure();
      ensureRunning();
    });
    if (headerRef.current) observer.observe(headerRef.current);
    const onResize = () => {
      measure();
      ensureRunning();
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [ensureRunning, measure]);

  // Apply layout immediately whenever metrics or virtual window changes
  useLayoutEffect(() => {
    applyFrame();
  }, [applyFrame, metrics, windowBase, count]);

  // Seed initial expansion on first card
  useLayoutEffect(() => {
    if (count > 0 && expansionMapRef.current.size === 0) {
      expansionMapRef.current.set(0, 1);
      applyFrame();
    }
  }, [applyFrame, count]);

  const step = useCallback(
    (delta: number) => {
      if (!canNavigate || delta === 0) return;
      hoveredVirtualRef.current = null;
      edgeVelRef.current = 0;
      const anchor = targetPosRef.current ?? Math.round(trackPosRef.current);
      targetPosRef.current = anchor + delta;
      ensureRunning();
    },
    [canNavigate, ensureRunning],
  );

  const focusVirtualCard = useCallback(
    (vIdx: number) => {
      if (!canNavigate) return;
      hoveredVirtualRef.current = vIdx;
      edgeVelRef.current = 0;
      targetPosRef.current = vIdx;
      ensureRunning();
    },
    [canNavigate, ensureRunning],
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

  const onTrackPointerEnter = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse" || !canUseHoverPointer()) return;
      pointerInsideRef.current = true;
      pointerClientXRef.current = event.clientX;
      const rect = trackRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        pointerNXRef.current = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      }
      ensureRunning();
    },
    [ensureRunning],
  );

  const onTrackPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse" || !canUseHoverPointer()) return;
      pointerInsideRef.current = true;
      pointerClientXRef.current = event.clientX;
      const rect = trackRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        pointerNXRef.current = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      }
      ensureRunning();
    },
    [ensureRunning],
  );

  const onTrackPointerLeave = useCallback(() => {
    pointerInsideRef.current = false;
    pointerClientXRef.current = null;
    pointerNXRef.current = 0.5;
    // Gently settle to nearest whole card when cursor leaves
    if (Math.abs(edgeVelRef.current) > 0.08) {
      targetPosRef.current = Math.round(trackPosRef.current + edgeVelRef.current * 0.25);
    }
    ensureRunning();
  }, [ensureRunning]);

  const onTrackPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!canNavigate || event.pointerType === "mouse") return;
      dragStartRef.current = { x: event.clientX, pointerId: event.pointerId };
      draggedRef.current = false;
    },
    [canNavigate],
  );

  const onTrackPointerUp = useCallback(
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
    const slots: Array<{ virtualIndex: number; product: Product }> = [];
    if (count === 1) {
      slots.push({ virtualIndex: 0, product: products[0] });
      return slots;
    }
    for (let off = WINDOW_LEFT; off <= WINDOW_RIGHT; off += 1) {
      const virtualIndex = windowBase + off;
      slots.push({ virtualIndex, product: products[wrapIndex(virtualIndex, count)] });
    }
    return slots;
  }, [count, products, windowBase]);

  const getOrCreateCardRef = useCallback((vIdx: number): CardRefs => {
    let existing = cardRefsMap.current.get(vIdx);
    if (!existing) {
      existing = {
        root: null,
        img: null,
        bottomScrim: null,
        topPrice: null,
        title: null,
        details: null,
        detailsInner: null,
        cta: null,
      };
      cardRefsMap.current.set(vIdx, existing);
    }
    return existing;
  }, []);

  if (count === 0) return null;

  const activeProduct = products[wrapIndex(activeDisplayIndex, count)];
  const activeNumber = wrapIndex(activeDisplayIndex, count) + 1;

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
          <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[var(--color-steel)]">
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
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--color-steel)]">
                {String(activeNumber).padStart(2, "0")} / {String(count).padStart(2, "0")}
              </span>
            </div>

            {canNavigate ? (
              <div className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] p-1 sm:hidden">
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

        {/* Compact Plasma-style prev/next controls — subtly glow when edge-drifting */}
        {canNavigate ? (
          <div className="hidden items-center gap-2 self-end sm:flex">
            <div className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] p-1">
              <button
                type="button"
                data-cursor
                onClick={() => step(-1)}
                aria-label="Previous piece"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] ${
                  edgeDir === -1
                    ? "bg-[var(--color-signal)]/20 text-[var(--color-signal)]"
                    : "text-[var(--color-paper)] hover:bg-white/10"
                }`}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                data-cursor
                onClick={() => step(1)}
                aria-label="Next piece"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] ${
                  edgeDir === 1
                    ? "bg-[var(--color-signal)]/20 text-[var(--color-signal)]"
                    : "text-[var(--color-paper)] hover:bg-white/10"
                }`}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Full-bleed edge-peeking fluid track */}
      <div
        ref={trackRef}
        className="relative overflow-x-clip select-none"
        style={{
          width: `${metrics.viewportW}px`,
          marginLeft: `${-metrics.anchorX}px`,
          height: `${metrics.cardH}px`,
          touchAction: "pan-y",
        }}
        onPointerEnter={onTrackPointerEnter}
        onPointerMove={onTrackPointerMove}
        onPointerLeave={onTrackPointerLeave}
        onPointerDown={onTrackPointerDown}
        onPointerUp={onTrackPointerUp}
        onPointerCancel={() => {
          dragStartRef.current = null;
        }}
      >
        <span className="sr-only" aria-live="polite">
          Showing {activeProduct.name}, item {activeNumber} of {count}
        </span>

        {visibleSlots.map(({ virtualIndex, product }) => {
          const image = product.images[0]?.url;
          const productPath = `/product/${toCleanSlug(product.slug || product.name)}`;
          const categoryLabel = formatCategoryLabel(product.category.name);
          const priceLabel = formatINR(product.price);
          const snippet = formatSnippet(product);

          return (
            <article
              key={virtualIndex}
              ref={(el) => {
                const refs = getOrCreateCardRef(virtualIndex);
                refs.root = el;
              }}
              className="group absolute left-0 top-0 cursor-pointer overflow-hidden rounded-[4px] border border-[var(--border)] bg-[var(--surface)] will-change-[transform,width]"
              onPointerEnter={() => {
                if (!canUseHoverPointer() || reduceMotion) return;
                hoveredVirtualRef.current = virtualIndex;
                ensureRunning();
              }}
              onClick={() => {
                if (draggedRef.current) {
                  draggedRef.current = false;
                  return;
                }
                const currentE = expansionMapRef.current.get(virtualIndex) ?? 0;
                if (currentE < 0.7) {
                  focusVirtualCard(virtualIndex);
                }
              }}
            >
              {/* Full-bleed image with continuous parallax & scale */}
              {image ? (
                <img
                  ref={(el) => {
                    getOrCreateCardRef(virtualIndex).img = el;
                  }}
                  src={image}
                  alt={product.images[0]?.alt || product.name}
                  draggable={false}
                  loading={Math.abs(virtualIndex - windowBase) <= 2 ? "eager" : "lazy"}
                  decoding="async"
                  className="pointer-events-none h-full w-full object-cover object-top will-change-transform"
                />
              ) : (
                <div className="h-full w-full bg-[var(--color-panel)]" />
              )}

              {/* Subtle neutral black scrim ONLY where top text overlays photo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-24"
                style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 100%)" }}
              />
              <div
                ref={(el) => {
                  getOrCreateCardRef(virtualIndex).bottomScrim = el;
                }}
                aria-hidden="true"
                className="scrim-eased-bottom pointer-events-none absolute inset-x-0 bottom-0 h-[68%]"
              />

              {/* Top-left category label + top-right price (crossfades out when elaborated) */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-5 sm:p-6">
                <span className="font-display text-base font-semibold tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)] sm:text-lg">
                  {categoryLabel}
                </span>
                {product.stock <= 0 ? (
                  <span className="rounded-full border border-white/20 bg-black/65 px-2.5 py-0.5 font-mono text-xs uppercase tracking-wider text-white/90 backdrop-blur">
                    Sold out
                  </span>
                ) : (
                  <span
                    ref={(el) => {
                      getOrCreateCardRef(virtualIndex).topPrice = el;
                    }}
                    className="font-mono text-xs font-medium text-white/90 drop-shadow-sm will-change-[opacity]"
                  >
                    {priceLabel}
                  </span>
                )}
              </div>

              {/* Bottom editorial overlay — smoothly driven by card expansion proportion */}
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <h3
                  ref={(el) => {
                    getOrCreateCardRef(virtualIndex).title = el;
                  }}
                  className="origin-bottom-left line-clamp-2 font-display text-lg font-semibold leading-tight tracking-[-0.015em] text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)] will-change-transform sm:text-xl"
                >
                  {product.name}
                </h3>

                <div
                  ref={(el) => {
                    getOrCreateCardRef(virtualIndex).details = el;
                  }}
                  className="overflow-hidden"
                  style={{ maxHeight: "0px" }}
                >
                  <div
                    ref={(el) => {
                      getOrCreateCardRef(virtualIndex).detailsInner = el;
                    }}
                    className="pt-2 will-change-[opacity,transform]"
                    style={{ opacity: 0, pointerEvents: "none" }}
                  >
                    <p className="line-clamp-2 max-w-[34ch] text-xs leading-relaxed text-white/82 sm:text-sm">
                      {snippet}
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <Link
                        ref={(el) => {
                          getOrCreateCardRef(virtualIndex).cta = el;
                        }}
                        to={productPath}
                        state={{ productPreview: product }}
                        data-cursor
                        tabIndex={-1}
                        onClick={(event) => {
                          const currentE = expansionMapRef.current.get(virtualIndex) ?? 0;
                          if (currentE < 0.55) event.preventDefault();
                        }}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-4 text-xs font-medium text-white backdrop-blur transition-colors hover:border-[var(--color-signal)] hover:bg-[var(--color-signal)] hover:text-[var(--color-void)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)]"
                      >
                        <span>{ctaLabel}</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </Link>
                      <span className="font-mono text-xs text-white/80">{priceLabel}</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
