import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import {
  ArrowUpRight,
  ChevronRight,
  Heart,
  Search,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type TouchEvent,
} from "react";
import { Link, useLocation } from "react-router-dom";

import { useCustomerAuth } from "@/auth/customerAuth";
import { ExpandingSearchPanel } from "@/components/layout/ExpandingSearchPanel";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Mascot } from "@/components/mascot/Mascot";
import { ExpandCollapseIcon, MenuIcon } from "@/components/shared/MorphIcons";
import { useDomains, useConcepts } from "@/features/reality/hooks/useReality";
import { useAllProducts, useCategories } from "@/hooks/useProducts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { useCartStore } from "@/stores/cartStore";
import { useSearchStore } from "@/stores/searchStore";
import { useWishlistStore } from "@/stores/wishlistStore";

type ActivePanel = "shop" | "reality" | "search" | "mobile" | null;

const HEADER_HEIGHT = 56;
const PANEL_EASE_OPEN = [0.22, 1, 0.36, 1] as const;
const PANEL_EASE_CLOSE = [0.4, 0, 1, 1] as const;
const OPEN_DURATION = 0.32;
const CLOSE_DURATION = 0.19;
const HOVER_OPEN_DELAY_MS = 120;
const HOVER_CLOSE_DELAY_MS = 250;

export function isBottomBarHiddenRoute(pathname: string): boolean {
  return pathname.startsWith("/checkout") || pathname.startsWith("/order-confirmation");
}

function isNavLinkActive(linkTo: string, pathname: string): boolean {
  if (linkTo === "/") return pathname === "/";
  return pathname.startsWith(linkTo);
}

interface CategoryMenuItem {
  id: string;
  slug: string;
  name: string;
  count: number;
  image: string | null;
  alt: string;
}

export function NavBar() {
  const cartCount = useCartStore((state) => state.totalCount());
  const toggleCart = useCartStore((state) => state.toggle);
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const searchOpen = useSearchStore((state) => state.isOpen);
  const openSearchStore = useSearchStore((state) => state.open);
  const closeSearchStore = useSearchStore((state) => state.close);
  const reduceMotion = useReducedMotion();
  const customerAuth = useCustomerAuth();
  const location = useLocation();
  const { scrollYProgress, scrollY } = useScroll();
  const isHome = location.pathname === "/";
  const wordmarkScale = useTransform(scrollY, [0, 260], [isHome && !reduceMotion ? 1.07 : 1, 1]);

  const { data: categories } = useCategories();
  const { data: allProductsData } = useAllProducts("newest");
  const { data: realityTopics } = useDomains();
  const { data: realityConcepts } = useConcepts({ page: 1 });

  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [hoveredCategorySlug, setHoveredCategorySlug] = useState<string | null>(null);
  const [mobileShopExpanded, setMobileShopExpanded] = useState(false);
  const [hoveredNavKey, setHoveredNavKey] = useState<string | null>(null);
  const [measuredPanelHeight, setMeasuredPanelHeight] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [preloadedImages, setPreloadedImages] = useState(false);

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const panelContentRef = useRef<HTMLDivElement>(null);
  const headerShellRef = useRef<HTMLDivElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const shopToggleRef = useRef<HTMLButtonElement>(null);
  const realityToggleRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileSwipeStartYRef = useRef<number | null>(null);
  const savedScrollYRef = useRef<number | null>(null);

  const hideBottomBar = isBottomBarHiddenRoute(location.pathname);

  // Build real categories with real counts and real product photos (no hardcoded counts)
  const categoryItems = useMemo<CategoryMenuItem[]>(() => {
    const products = allProductsData?.items ?? [];
    if (!categories?.length) return [];
    const bySlug = new Map<string, { count: number; image: string | null; alt: string }>();
    for (const product of products) {
      const slug = product.category.slug;
      const entry = bySlug.get(slug) ?? {
        count: 0,
        image: null,
        alt: formatCategoryLabel(product.category.name),
      };
      entry.count += 1;
      if (!entry.image && product.stock > 0 && product.images[0]?.url) {
        entry.image = product.images[0].url;
        entry.alt = product.images[0].alt || product.name;
      }
      bySlug.set(slug, entry);
    }
    for (const product of products) {
      const slug = product.category.slug;
      const entry = bySlug.get(slug);
      if (entry && !entry.image && product.images[0]?.url) {
        entry.image = product.images[0].url;
        entry.alt = product.images[0].alt || product.name;
      }
    }
    return categories
      .map((cat) => {
        const meta = bySlug.get(cat.slug);
        return {
          id: cat.id,
          slug: cat.slug,
          name: formatCategoryLabel(cat.name),
          count: meta?.count ?? 0,
          image: meta?.image ?? null,
          alt: meta?.alt ?? formatCategoryLabel(cat.name),
        };
      })
      .filter((item) => item.count > 0);
  }, [allProductsData?.items, categories]);

  const totalProducts = allProductsData?.total ?? allProductsData?.items.length ?? 0;
  const activeCategory = useMemo(() => {
    if (!categoryItems.length) return null;
    return (
      categoryItems.find((item) => item.slug === hoveredCategorySlug) ??
      categoryItems.find((item) => item.image) ??
      categoryItems[0]
    );
  }, [categoryItems, hoveredCategorySlug]);

  const topicCount = realityTopics?.length ?? 0;
  const conceptCount = realityConcepts?.total ?? 0;

  // Track subtle scroll compaction indicator
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Preload category preview images during idle once catalogue loads
  useEffect(() => {
    if (preloadedImages || !categoryItems.length) return;
    const runPreload = () => {
      for (const item of categoryItems) {
        if (!item.image) continue;
        const img = new Image();
        img.src = item.image;
      }
      setPreloadedImages(true);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(runPreload, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(runPreload, 1200);
    return () => window.clearTimeout(id);
  }, [categoryItems, preloadedImages]);

  // Sync external searchStore trigger (e.g. "/" hotkey or other components) with expanding panel
  useEffect(() => {
    if (searchOpen && activePanel !== "search") {
      lastTriggerRef.current = searchTriggerRef.current;
      setActivePanel("search");
    } else if (!searchOpen && activePanel === "search") {
      setActivePanel(null);
    }
  }, [activePanel, searchOpen]);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current != null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const closePanel = useCallback(
    (restoreFocus = false) => {
      clearTimers();
      setActivePanel(null);
      setHoveredNavKey(null);
      setMobileShopExpanded(false);
      closeSearchStore();
      if (restoreFocus && lastTriggerRef.current?.isConnected) {
        const target = lastTriggerRef.current;
        window.setTimeout(() => target.focus(), 40);
      }
    },
    [clearTimers, closeSearchStore],
  );

  // Close on route change immediately without restoring focus into old triggers
  useEffect(() => {
    closePanel(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  // Close on outside click
  useEffect(() => {
    if (!activePanel) return;
    const onPointerDown = (event: PointerEvent) => {
      const node = event.target as Node | null;
      if (node && headerShellRef.current && !headerShellRef.current.contains(node)) {
        closePanel(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [activePanel, closePanel]);

  // Global Escape closes any open expanding panel and returns focus to trigger
  useEffect(() => {
    if (!activePanel) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePanel(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePanel, closePanel]);

  // Lock background scroll while mobile expanding menu is open without shifting sticky header offscreen
  useEffect(() => {
    if (activePanel !== "mobile") return;
    savedScrollYRef.current = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
      if (savedScrollYRef.current != null) {
        window.scrollTo({ top: savedScrollYRef.current, behavior: "instant" });
        savedScrollYRef.current = null;
      }
    };
  }, [activePanel]);

  // Focus first link when mobile menu opens
  useEffect(() => {
    if (activePanel !== "mobile") return;
    const id = window.setTimeout(() => {
      panelContentRef.current?.querySelector<HTMLElement>("a[href], button")?.focus();
    }, 60);
    return () => window.clearTimeout(id);
  }, [activePanel]);

  // Measure active panel height continuously so header shell morphs cleanly without squishing
  useLayoutEffect(() => {
    if (!activePanel) {
      setMeasuredPanelHeight(0);
      return;
    }
    const el = panelContentRef.current;
    if (!el) return;
    const update = () => setMeasuredPanelHeight(el.scrollHeight);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activePanel, mobileShopExpanded, categoryItems.length, topicCount]);

  // Hover intent handlers for Shop and Reality desktop dropdowns
  const scheduleOpen = (panel: "shop" | "reality", trigger: HTMLElement | null) => {
    clearTimers();
    if (activePanel === "shop" || activePanel === "reality") {
      // Already open: morph immediately with zero delay
      lastTriggerRef.current = trigger;
      setHoveredNavKey(panel);
      setActivePanel(panel);
      return;
    }
    openTimerRef.current = window.setTimeout(() => {
      lastTriggerRef.current = trigger;
      setHoveredNavKey(panel);
      setActivePanel(panel);
    }, HOVER_OPEN_DELAY_MS);
  };

  const scheduleClose = () => {
    if (activePanel === "search" || activePanel === "mobile") return;
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setActivePanel(null);
      setHoveredNavKey(null);
    }, HOVER_CLOSE_DELAY_MS);
  };

  const cancelClose = () => {
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleTogglePanel = (
    panel: "shop" | "reality" | "search" | "mobile",
    trigger: HTMLElement | null,
  ) => {
    clearTimers();
    if (activePanel === panel) {
      closePanel(true);
      return;
    }
    lastTriggerRef.current = trigger;
    if (panel === "search") {
      openSearchStore();
    } else {
      closeSearchStore();
    }
    setActivePanel(panel);
    setHoveredNavKey(panel === "shop" || panel === "reality" ? panel : null);
  };

  const handleTriggerKeyDown = (
    event: KeyboardEvent<HTMLElement>,
    panel: "shop" | "reality",
    trigger: HTMLElement | null,
  ) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      clearTimers();
      lastTriggerRef.current = trigger;
      setActivePanel(panel);
      setHoveredNavKey(panel);
      window.setTimeout(() => {
        panelContentRef.current?.querySelector<HTMLElement>("a[href], button")?.focus();
      }, 60);
    }
  };

  // Track bag additions to pulse count feedback subtly
  const prevCartCountRef = useRef(cartCount);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setBagPulseKey((k) => k + 1);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  // Mobile swipe-up close gesture inside expanding panel
  const handleMobileTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    mobileSwipeStartYRef.current = event.touches[0]?.clientY ?? null;
  };
  const handleMobileTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startY = mobileSwipeStartYRef.current;
    mobileSwipeStartYRef.current = null;
    if (startY == null) return;
    const endY = event.changedTouches[0]?.clientY ?? startY;
    if (startY - endY > 68) {
      closePanel(true);
    }
  };

  const isExpanded = activePanel !== null;
  const targetSurfaceHeight = isExpanded ? HEADER_HEIGHT + measuredPanelHeight : HEADER_HEIGHT;

  const stagger = (idx: number) =>
    reduceMotion
      ? { duration: 0.01 }
      : {
          duration: 0.24,
          delay: Math.min(idx * 0.035, 0.28),
          ease: PANEL_EASE_OPEN,
        };

  return (
    <>
      {/* Backdrop behind expanding header surface */}
      <AnimatePresence>
        {isExpanded ? (
          <motion.div
            key="nav-expand-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reduceMotion ? 0.01 : isExpanded ? 0.22 : CLOSE_DURATION,
              ease: PANEL_EASE_OPEN,
            }}
            onClick={() => closePanel(false)}
            className="fixed inset-0 z-[45] bg-[#171512]/45"
          />
        ) : null}
      </AnimatePresence>

      {/* Outer sticky header reserves exact 56px height so expanding surface causes ZERO layout shift */}
      <header className="sticky top-0 z-50 h-14">
        <div
          ref={headerShellRef}
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          className="surface-paper absolute inset-x-0 top-0 overflow-hidden border-b border-[var(--fg-line)]"
        >
          <motion.div
            initial={false}
            animate={{ height: targetSurfaceHeight }}
            transition={
              reduceMotion
                ? { duration: 0.01 }
                : {
                    duration: isExpanded ? OPEN_DURATION : CLOSE_DURATION,
                    ease: isExpanded ? PANEL_EASE_OPEN : PANEL_EASE_CLOSE,
                  }
            }
            className="relative flex flex-col"
          >
            {/* Permanent top header row */}
            <div
              className={`mx-auto flex h-14 w-full max-w-6xl shrink-0 items-center justify-between gap-2 px-4 transition-opacity sm:gap-3 sm:px-6 ${
                scrolled && !isExpanded ? "bg-[var(--paper)]" : ""
              }`}
            >
              <div className="flex min-w-0 items-center gap-5 lg:gap-7">
                <Link
                  to="/"
                  onClick={() => closePanel(false)}
                  className="font-wordmark inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-lg text-[var(--fg)]"
                >
                  <motion.span
                    style={isHome && !reduceMotion ? { scale: wordmarkScale, transformOrigin: "left center" } : undefined}
                    className="inline-flex items-center gap-1 will-change-transform"
                  >
                    <span>FSOCIETY</span>
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#FF4D14]" />
                  </motion.span>
                </Link>

                {/* Primary desktop & tablet navigation (md+ / 768px+) */}
                <nav
                  aria-label="Primary navigation"
                  className="hidden items-center gap-5 text-xs font-medium md:flex"
                  onMouseLeave={() => setHoveredNavKey(null)}
                >
                  {/* Home */}
                  <div
                    className="relative"
                    onMouseEnter={() => {
                      clearTimers();
                      setHoveredNavKey("home");
                      if (activePanel === "shop" || activePanel === "reality") {
                        scheduleClose();
                      }
                    }}
                  >
                    <Link
                      to="/"
                      onClick={() => closePanel(false)}
                      onFocus={() => setHoveredNavKey("home")}
                      className={`relative inline-flex min-h-10 items-center whitespace-nowrap transition-colors ${
                        isNavLinkActive("/", location.pathname)
                          ? "text-[var(--fg)]"
                          : "text-[var(--fg-soft)] hover:text-[var(--fg)]"
                      }`}
                    >
                      Home
                      {(hoveredNavKey === "home" || (!hoveredNavKey && isNavLinkActive("/", location.pathname))) ? (
                        <motion.span
                          layoutId="nav-active-underline"
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { duration: 0.24, ease: PANEL_EASE_OPEN }
                          }
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-[#FF4D14]"
                        />
                      ) : null}
                    </Link>
                  </div>

                  {/* Shop with morphing dropdown */}
                  <div
                    className="relative flex items-center"
                    onMouseEnter={() => scheduleOpen("shop", shopToggleRef.current)}
                    onKeyDown={(e) => handleTriggerKeyDown(e, "shop", shopToggleRef.current)}
                  >
                    <Link
                      to="/shop"
                      onClick={() => closePanel(false)}
                      className={`relative inline-flex min-h-10 items-center whitespace-nowrap transition-colors ${
                        isNavLinkActive("/shop", location.pathname) || activePanel === "shop"
                          ? "text-[var(--fg)]"
                          : "text-[var(--fg-soft)] hover:text-[var(--fg)]"
                      }`}
                    >
                      Shop
                      {(hoveredNavKey === "shop" ||
                        activePanel === "shop" ||
                        (!hoveredNavKey && !activePanel && isNavLinkActive("/shop", location.pathname))) ? (
                        <motion.span
                          layoutId="nav-active-underline"
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { duration: 0.24, ease: PANEL_EASE_OPEN }
                          }
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-[#FF4D14]"
                        />
                      ) : null}
                    </Link>
                    <button
                      ref={shopToggleRef}
                      type="button"
                      aria-label="Toggle Shop categories menu"
                      aria-haspopup="true"
                      aria-expanded={activePanel === "shop"}
                      aria-controls="expanding-header-panel"
                      onClick={() => handleTogglePanel("shop", shopToggleRef.current)}
                      className="ml-0.5 inline-flex h-8 w-6 items-center justify-center rounded-[4px] text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
                    >
                      <ExpandCollapseIcon expanded={activePanel === "shop"} size={13} />
                    </button>
                  </div>

                  {/* Reality with morphing dropdown */}
                  <div
                    className="relative flex items-center"
                    onMouseEnter={() => scheduleOpen("reality", realityToggleRef.current)}
                    onKeyDown={(e) => handleTriggerKeyDown(e, "reality", realityToggleRef.current)}
                  >
                    <Link
                      to="/reality"
                      onClick={() => closePanel(false)}
                      className={`relative inline-flex min-h-10 items-center whitespace-nowrap transition-colors ${
                        isNavLinkActive("/reality", location.pathname) || activePanel === "reality"
                          ? "text-[var(--fg)]"
                          : "text-[var(--fg-soft)] hover:text-[var(--fg)]"
                      }`}
                    >
                      Reality
                      {(hoveredNavKey === "reality" ||
                        activePanel === "reality" ||
                        (!hoveredNavKey && !activePanel && isNavLinkActive("/reality", location.pathname))) ? (
                        <motion.span
                          layoutId="nav-active-underline"
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { duration: 0.24, ease: PANEL_EASE_OPEN }
                          }
                          className="absolute inset-x-0 bottom-0 h-[2px] bg-[#FF4D14]"
                        />
                      ) : null}
                    </Link>
                    <button
                      ref={realityToggleRef}
                      type="button"
                      aria-label="Toggle Reality topics menu"
                      aria-haspopup="true"
                      aria-expanded={activePanel === "reality"}
                      aria-controls="expanding-header-panel"
                      onClick={() => handleTogglePanel("reality", realityToggleRef.current)}
                      className="ml-0.5 inline-flex h-8 w-6 items-center justify-center rounded-[4px] text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
                    >
                      <ExpandCollapseIcon expanded={activePanel === "reality"} size={13} />
                    </button>
                  </div>
                </nav>
              </div>

              {/* Right controls */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  ref={searchTriggerRef}
                  type="button"
                  aria-label="Search"
                  aria-expanded={activePanel === "search"}
                  aria-controls="expanding-header-panel"
                  onClick={() => handleTogglePanel("search", searchTriggerRef.current)}
                  className={`flex h-9 items-center justify-center rounded-[4px] border bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors max-lg:w-9 lg:w-36 lg:justify-between lg:px-3 xl:w-44 ${
                    activePanel === "search"
                      ? "border-[#FF4D14]"
                      : "border-[var(--fg-line)] hover:border-[var(--fg-line-strong)]"
                  }`}
                >
                  <span className="hidden text-xs text-[var(--fg-muted)] lg:inline">Search</span>
                  <Search size={14} aria-hidden="true" />
                </button>

                {/* Desktop & tablet utility controls (move into expanding menu on mobile) */}
                <Link
                  to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
                  aria-label={customerAuth.isSignedIn ? "Your account" : "Sign in or create an account"}
                  title={customerAuth.isSignedIn ? "Your account" : "Sign in"}
                  className="hidden h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] md:flex"
                >
                  <UserRound size={15} aria-hidden="true" />
                </Link>

                <Link
                  to="/wishlist"
                  aria-label="Wishlist"
                  className="relative hidden h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] md:flex"
                >
                  <Heart size={15} aria-hidden="true" />
                  {wishlistCount > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF4D14] px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-[#171512]">
                      {wishlistCount}
                    </span>
                  ) : null}
                </Link>

                <ThemeToggle
                  iconSize={15}
                  className="relative hidden h-9 w-9 items-center justify-center overflow-hidden rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] md:flex"
                />

                {/* Bag button: always visible on md+, and on mobile ONLY when bottom bar is hidden (checkout/order-confirmation) */}
                <button
                  type="button"
                  aria-label={cartCount > 0 ? `Bag, ${cartCount} items` : "Bag"}
                  onClick={toggleCart}
                  className={`relative h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-2.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--fg-line-strong)] sm:px-3 ${
                    hideBottomBar ? "flex" : "hidden md:flex"
                  }`}
                >
                  <span className="hidden sm:inline">Bag</span>
                  <ShoppingBag size={14} aria-hidden="true" />
                  {cartCount > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF4D14] px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-[#171512]">
                      {cartCount}
                    </span>
                  ) : null}
                  <AnimatePresence>
                    {bagPulseKey > 0 && !reduceMotion ? (
                      <motion.span
                        key={bagPulseKey}
                        aria-hidden="true"
                        initial={{ opacity: 1, y: 0, scale: 0.9 }}
                        animate={{ opacity: 0, y: -20, scale: 1.05 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.55, ease: "easeOut" }}
                        className="pointer-events-none absolute -top-3 right-0 font-mono text-[11px] font-bold text-[#C2360A]"
                      >
                        +1
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </button>

                {/* Mobile expanding menu toggle button (md:hidden) */}
                <button
                  ref={mobileMenuTriggerRef}
                  type="button"
                  aria-label={activePanel === "mobile" ? "Close menu" : "Open menu"}
                  aria-expanded={activePanel === "mobile"}
                  aria-controls="expanding-header-panel"
                  onClick={() => handleTogglePanel("mobile", mobileMenuTriggerRef.current)}
                  className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] md:hidden"
                >
                  <MenuIcon open={activePanel === "mobile"} size={18} />
                </button>
              </div>
            </div>

            {/* Subtle scroll progress bar when panel is closed */}
            {!reduceMotion && !isExpanded ? (
              <motion.div
                aria-hidden="true"
                style={{ scaleX: scrollYProgress }}
                className="pointer-events-none absolute inset-x-0 top-[54px] h-[2px] origin-left bg-[#FF4D14]"
              />
            ) : null}

            {/* Expanding unified panel body (Shop / Reality / Search / Mobile Menu) */}
            <div
              id="expanding-header-panel"
              role="region"
              aria-label={
                activePanel === "shop"
                  ? "Shop categories"
                  : activePanel === "reality"
                    ? "Reality knowledge map"
                    : activePanel === "search"
                      ? "Product search"
                      : "Navigation menu"
              }
              aria-hidden={!isExpanded}
              className={`border-t border-[var(--fg-line)] ${
                activePanel === "mobile"
                  ? "max-h-[calc(100svh-56px)] overflow-y-auto overscroll-contain"
                  : "overflow-hidden"
              }`}
              style={{ display: isExpanded ? "block" : "none" }}
            >
              <div ref={panelContentRef}>
                <AnimatePresence mode="wait" initial={false}>
                  {activePanel === "shop" ? (
                    <motion.div
                      key="panel-shop"
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : { duration: 0.22, ease: PANEL_EASE_OPEN }
                      }
                      className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 md:grid-cols-[1.2fr_0.8fr]"
                    >
                      <div>
                        <div className="mb-4 flex items-end justify-between border-b border-[var(--fg-line)] pb-3">
                          <div>
                            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--fg-accent)]">
                              Store catalogue
                            </p>
                            <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
                              {totalProducts > 0
                                ? `${totalProducts} pieces across ${categoryItems.length} categories`
                                : "Browse FSOCIETY categories"}
                            </p>
                          </div>
                          <Link
                            to="/shop"
                            onClick={() => closePanel(false)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-[4px] bg-[var(--inverse-bg)] px-3.5 text-xs font-semibold text-[var(--inverse-text)] transition-opacity hover:opacity-90"
                          >
                            Shop all{totalProducts > 0 ? ` (${totalProducts})` : ""}
                            <ArrowUpRight size={13} aria-hidden="true" />
                          </Link>
                        </div>

                        <ul className="grid grid-cols-2 gap-1.5">
                          {categoryItems.map((item, idx) => {
                            const selected = activeCategory?.slug === item.slug;
                            return (
                              <motion.li
                                key={item.id}
                                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={stagger(idx)}
                              >
                                <Link
                                  to={`/shop?category=${encodeURIComponent(item.slug)}`}
                                  onMouseEnter={() => setHoveredCategorySlug(item.slug)}
                                  onFocus={() => setHoveredCategorySlug(item.slug)}
                                  onClick={() => closePanel(false)}
                                  className={`flex min-h-11 items-center justify-between rounded-[4px] border px-3.5 py-2 text-sm font-medium transition-colors ${
                                    selected
                                      ? "border-[#FF4D14] bg-[var(--surface-card)] text-[var(--fg)]"
                                      : "border-transparent text-[var(--fg-soft)] hover:border-[var(--fg-line)] hover:bg-[var(--surface-card)] hover:text-[var(--fg)]"
                                  }`}
                                >
                                  <span>{item.name}</span>
                                  <span className="font-mono text-xs tabular-nums text-[var(--fg-muted)]">
                                    {item.count}
                                  </span>
                                </Link>
                              </motion.li>
                            );
                          })}
                        </ul>

                        <div className="mt-4 flex items-center gap-4 border-t border-[var(--fg-line)] pt-3 text-xs">
                          <Link
                            to="/shop?in_stock=1"
                            onClick={() => closePanel(false)}
                            className="font-medium text-[var(--fg)] underline decoration-[#FF4D14] underline-offset-4 hover:text-[var(--fg-accent)]"
                          >
                            In stock only ↗
                          </Link>
                          <Link
                            to="/shop?sort=price_asc"
                            onClick={() => closePanel(false)}
                            className="text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          >
                            Low to high
                          </Link>
                          <Link
                            to="/shop?sort=newest"
                            onClick={() => closePanel(false)}
                            className="text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          >
                            New arrivals
                          </Link>
                        </div>
                      </div>

                      {/* Real product preview image area — true garment colour, zero overlay tint */}
                      <div className="hidden md:block">
                        <Link
                          to={
                            activeCategory
                              ? `/shop?category=${encodeURIComponent(activeCategory.slug)}`
                              : "/shop"
                          }
                          onClick={() => closePanel(false)}
                          className="group block overflow-hidden rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)]"
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-well)]">
                            <AnimatePresence mode="wait" initial={false}>
                              {activeCategory?.image ? (
                                <motion.img
                                  key={activeCategory.slug}
                                  src={activeCategory.image}
                                  alt={activeCategory.alt}
                                  initial={reduceMotion ? false : { opacity: 0, scale: 1.04 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                                  transition={
                                    reduceMotion
                                      ? { duration: 0.01 }
                                      : { duration: 0.24, ease: PANEL_EASE_OPEN }
                                  }
                                  className="h-full w-full object-cover object-top"
                                />
                              ) : null}
                            </AnimatePresence>
                          </div>
                          {activeCategory ? (
                            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                              <span className="font-semibold text-[var(--fg)]">
                                {activeCategory.name}
                              </span>
                              <span className="font-mono tabular-nums text-[var(--fg-muted)]">
                                {activeCategory.count}{" "}
                                {activeCategory.count === 1 ? "piece" : "pieces"} ↗
                              </span>
                            </div>
                          ) : null}
                        </Link>
                      </div>
                    </motion.div>
                  ) : activePanel === "reality" ? (
                    <motion.div
                      key="panel-reality"
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : { duration: 0.22, ease: PANEL_EASE_OPEN }
                      }
                      className="mx-auto grid max-w-6xl gap-8 px-4 py-6 sm:px-6 md:grid-cols-[1.25fr_0.75fr]"
                    >
                      <div>
                        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#FF4D14]/40 pb-3">
                          <div>
                            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-accent)]">
                              FSOCIETY / Reality
                            </p>
                            <p className="mt-1 max-w-[46ch] text-sm text-[var(--fg-soft)]">
                              A source-backed map of how people and the world actually work.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                            {topicCount > 0 ? (
                              <span className="rounded-[4px] bg-[var(--color-signal-dim)] px-2 py-1 font-semibold text-[var(--fg-accent)]">
                                {topicCount} topics
                              </span>
                            ) : null}
                            {conceptCount > 0 ? (
                              <span className="rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-2 py-1 font-semibold text-[var(--fg)]">
                                {conceptCount} concepts
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-3">
                          {(realityTopics ?? []).map((topic, idx) => (
                            <motion.div
                              key={topic.id}
                              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={stagger(idx)}
                            >
                              <Link
                                to={`/reality/topics/${topic.slug}`}
                                onClick={() => closePanel(false)}
                                className="flex min-h-10 items-center justify-between gap-2 rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-3 py-2 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[#FF4D14]"
                              >
                                <span className="line-clamp-1">{topic.name}</span>
                                <ChevronRight
                                  size={12}
                                  className="shrink-0 text-[var(--fg-accent)]"
                                  aria-hidden="true"
                                />
                              </Link>
                            </motion.div>
                          ))}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--fg-line)] pt-3 text-xs">
                          <Link
                            to="/reality"
                            onClick={() => closePanel(false)}
                            className="inline-flex min-h-9 items-center gap-1 rounded-[4px] bg-[#FF4D14] px-3.5 font-semibold text-[#171512] transition-colors hover:bg-[#E03E09]"
                          >
                            Enter Reality <ArrowUpRight size={13} aria-hidden="true" />
                          </Link>
                          <Link
                            to="/reality/topics"
                            onClick={() => closePanel(false)}
                            className="font-medium text-[var(--fg)] underline decoration-[#FF4D14] underline-offset-4 hover:text-[var(--fg-accent)]"
                          >
                            All topics
                          </Link>
                          <Link
                            to="/reality/concepts"
                            onClick={() => closePanel(false)}
                            className="text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          >
                            All concepts
                          </Link>
                        </div>
                      </div>

                      <div className="hidden md:block">
                        <Link
                          to="/reality"
                          onClick={() => closePanel(false)}
                          className="relative flex h-full flex-col items-center justify-center rounded-[4px] border border-[#FF4D14]/45 bg-[var(--surface-card)] p-4 text-center transition-colors hover:border-[#FF4D14]"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute left-2 top-2 h-2.5 w-2.5 border-l-2 border-t-2 border-[#FF4D14]"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute right-2 top-2 h-2.5 w-2.5 border-r-2 border-t-2 border-[#FF4D14]"
                          />
                          <img
                            src="/reality-mascot-base.png"
                            alt="FSOCIETY Reality mascot"
                            className="h-44 w-auto object-contain"
                          />
                          <span className="mt-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--fg-accent)]">
                            Concepts, not opinions ↗
                          </span>
                        </Link>
                      </div>
                    </motion.div>
                  ) : activePanel === "search" ? (
                    <motion.div
                      key="panel-search"
                      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : { duration: 0.18, ease: PANEL_EASE_OPEN }
                      }
                    >
                      <ExpandingSearchPanel active={activePanel === "search"} onClose={() => closePanel(true)} />
                    </motion.div>
                  ) : activePanel === "mobile" ? (
                    <motion.div
                      key="panel-mobile"
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : { duration: 0.24, ease: PANEL_EASE_OPEN }
                      }
                      onTouchStart={handleMobileTouchStart}
                      onTouchEnd={handleMobileTouchEnd}
                      className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 md:hidden"
                    >
                      {/* Compact utility bar with small mascot presence + Wishlist + Theme */}
                      <div className="mb-4 flex items-center justify-between border-b border-[var(--fg-line)] pb-3">
                        <div className="flex items-center gap-2.5">
                          <Mascot
                            directions="/mascot-directions.webp"
                            reactions="/mascot-reactions.webp"
                            size={38}
                            label="FSOCIETY menu mascot"
                          />
                          <div>
                            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--fg-accent)]">
                              Chennai · Live store
                            </p>
                            <p className="text-xs text-[var(--fg-muted)]">
                              {totalProducts > 0 ? `${totalProducts} pieces` : "Explore drops"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            to="/wishlist"
                            onClick={() => closePanel(false)}
                            aria-label="Wishlist"
                            className="relative flex h-11 w-11 items-center justify-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)]"
                          >
                            <Heart size={16} aria-hidden="true" />
                            {wishlistCount > 0 ? (
                              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF4D14] px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-[#171512]">
                                {wishlistCount}
                              </span>
                            ) : null}
                          </Link>
                          <ThemeToggle
                            iconSize={16}
                            className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)]"
                          />
                        </div>
                      </div>

                      <nav aria-label="Mobile menu" className="flex flex-col gap-1">
                        {/* Home */}
                        <motion.div
                          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={stagger(0)}
                        >
                          <Link
                            to="/"
                            onClick={() => closePanel(false)}
                            className={`flex min-h-12 items-center justify-between border-b border-[var(--fg-line)] font-display text-2xl font-semibold ${
                              isNavLinkActive("/", location.pathname)
                                ? "text-[var(--fg-accent)]"
                                : "text-[var(--fg)]"
                            }`}
                          >
                            <span>Home</span>
                            <ChevronRight size={18} className="text-[var(--fg-muted)]" aria-hidden="true" />
                          </Link>
                        </motion.div>

                        {/* Shop with inline accordion */}
                        <motion.div
                          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={stagger(1)}
                          className="border-b border-[var(--fg-line)]"
                        >
                          <div className="flex min-h-12 items-center justify-between gap-2">
                            <Link
                              to="/shop"
                              onClick={() => closePanel(false)}
                              className={`flex flex-1 items-center font-display text-2xl font-semibold ${
                                isNavLinkActive("/shop", location.pathname)
                                  ? "text-[var(--fg-accent)]"
                                  : "text-[var(--fg)]"
                              }`}
                            >
                              Shop
                              {totalProducts > 0 ? (
                                <span className="ml-2 font-mono text-xs font-medium tabular-nums text-[var(--fg-muted)]">
                                  {totalProducts}
                                </span>
                              ) : null}
                            </Link>
                            <button
                              type="button"
                              aria-label={
                                mobileShopExpanded
                                  ? "Collapse Shop categories"
                                  : "Expand Shop categories"
                              }
                              aria-expanded={mobileShopExpanded}
                              onClick={() => setMobileShopExpanded((prev) => !prev)}
                              className="flex h-11 w-11 items-center justify-center rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg)]"
                            >
                              <ExpandCollapseIcon expanded={mobileShopExpanded} size={18} />
                            </button>
                          </div>

                          <AnimatePresence initial={false}>
                            {mobileShopExpanded ? (
                              <motion.div
                                key="mobile-shop-accordion"
                                initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                                transition={
                                  reduceMotion
                                    ? { duration: 0.01 }
                                    : { duration: 0.24, ease: PANEL_EASE_OPEN }
                                }
                                className="overflow-hidden"
                              >
                                <div className="grid grid-cols-2 gap-1.5 pb-3 pt-1">
                                  <Link
                                    to="/shop"
                                    onClick={() => closePanel(false)}
                                    className="col-span-2 flex min-h-11 items-center justify-between rounded-[4px] bg-[#171512] px-3.5 text-xs font-semibold text-[#F0EDE1]"
                                  >
                                    <span>Shop all styles</span>
                                    <span className="font-mono tabular-nums">
                                      {totalProducts > 0 ? `${totalProducts} ↗` : "↗"}
                                    </span>
                                  </Link>
                                  {categoryItems.map((item) => (
                                    <Link
                                      key={item.id}
                                      to={`/shop?category=${encodeURIComponent(item.slug)}`}
                                      onClick={() => closePanel(false)}
                                      className="flex min-h-11 items-center justify-between rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--fg)]"
                                    >
                                      <span className="truncate">{item.name}</span>
                                      <span className="ml-1 font-mono text-[11px] tabular-nums text-[var(--fg-muted)]">
                                        {item.count}
                                      </span>
                                    </Link>
                                  ))}
                                </div>
                              </motion.div>
                            ) : null}
                          </AnimatePresence>
                        </motion.div>

                        {/* Reality — prominent orange-accented block */}
                        <motion.div
                          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={stagger(2)}
                          className="my-2 rounded-[4px] border border-[#FF4D14]/45 border-l-4 border-l-[#FF4D14] bg-[var(--color-signal-dim)] p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to="/reality"
                              onClick={() => closePanel(false)}
                              className="font-display text-2xl font-semibold text-[var(--fg)]"
                            >
                              Reality
                            </Link>
                            <span className="rounded-[4px] bg-[var(--inverse-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--inverse-text)]">
                              {topicCount > 0 ? `${topicCount} topics` : "Explore"}
                              {conceptCount > 0 ? ` · ${conceptCount}` : ""}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[var(--fg-soft)]">
                            Concepts, not opinions — source-backed map of reality.
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <Link
                              to="/reality/topics"
                              onClick={() => closePanel(false)}
                              className="inline-flex min-h-9 items-center rounded-[4px] bg-[#FF4D14] px-3 text-xs font-semibold text-[#171512]"
                            >
                              Browse topics
                            </Link>
                            <Link
                              to="/reality/concepts"
                              onClick={() => closePanel(false)}
                              className="inline-flex min-h-9 items-center rounded-[4px] border border-[var(--fg-line-strong)] bg-[var(--surface-bg)] px-3 text-xs font-semibold text-[var(--fg)]"
                            >
                              All concepts
                            </Link>
                          </div>
                        </motion.div>

                        {/* Secondary links */}
                        <motion.div
                          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={stagger(3)}
                          className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-sm"
                        >
                          {[
                            {
                              to: customerAuth.isSignedIn ? "/account" : "/sign-in",
                              label: customerAuth.isSignedIn ? "Account" : "Sign in",
                            },
                            { to: "/about", label: "About us" },
                            { to: "/contact", label: "Contact" },
                            { to: "/shipping", label: "Shipping & returns" },
                            { to: "/privacy-policy", label: "Privacy policy" },
                            { to: "/terms-of-service", label: "Terms of service" },
                          ].map((sec) => (
                            <Link
                              key={sec.to}
                              to={sec.to}
                              onClick={() => closePanel(false)}
                              className="flex min-h-11 items-center text-[var(--fg-soft)] hover:text-[var(--fg)]"
                            >
                              {sec.label}
                            </Link>
                          ))}
                        </motion.div>
                      </nav>

                      {/* Subtle swipe handle */}
                      <div aria-hidden="true" className="mx-auto mt-4 h-1 w-10 rounded-full bg-[var(--fg-line-strong)]" />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </header>
    </>
  );
}
