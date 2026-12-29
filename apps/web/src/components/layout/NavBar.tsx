import { AnimatePresence, motion, useReducedMotion, useScroll } from "motion/react";
import { Heart, Search, ShoppingBag, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useCartStore } from "@/stores/cartStore";
import { useSearchStore } from "@/stores/searchStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { useCustomerAuth } from "@/auth/customerAuth";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { MotionNumber } from "@/components/motion/MotionNumber";
import { MenuIcon } from "@/components/shared/MorphIcons";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/reality", label: "Reality" },
  { to: "/shop?category=dress", label: "Dresses" },
  { to: "/shop?category=saree", label: "Sarees" },
  { to: "/shop?category=tops", label: "Tops" },
  { to: "/shop?category=skirts", label: "Skirts" },
  { to: "/shop?category=t-shirts", label: "T-Shirts" },
  { to: "/wishlist", label: "Wishlist" },
];

function isNavLinkActive(linkTo: string, pathname: string, search: string): boolean {
  const [linkPath, linkQuery] = linkTo.split("?");
  if (linkQuery) {
    return pathname === linkPath && search === `?${linkQuery}`;
  }
  if (linkPath === "/shop") {
    return pathname === "/shop" && !new URLSearchParams(search).get("category");
  }
  if (linkPath === "/") return pathname === "/";
  return pathname.startsWith(linkPath);
}

export function NavBar() {
  const cartCount = useCartStore((state) => state.totalCount());
  const toggleCart = useCartStore((state) => state.toggle);
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const openSearch = useSearchStore((state) => state.open);
  const reduceMotion = useReducedMotion();
  const customerAuth = useCustomerAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const navigatingCloseRef = useRef(false);
  const location = useLocation();
  const { scrollYProgress } = useScroll();

  const dialogRef = useDialogFocusRestore<HTMLDivElement>(
    mobileOpen,
    () => !navigatingCloseRef.current,
  );

  // Track bag additions to trigger a brief "+1" float on the header badge
  const prevCartCountRef = useRef(cartCount);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setBagPulseKey((k) => k + 1);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  useEffect(() => {
    navigatingCloseRef.current = true;
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  return (
    <>
      <header className="surface-paper sticky top-0 z-40 border-b border-[var(--fg-line)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <Link
              to="/"
              data-cursor
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-display text-lg font-bold tracking-[-0.03em] text-[var(--fg)]"
            >
              <span>FSOCIETY</span>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#FF4D14]" />
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-4 text-xs font-medium md:flex"
              onMouseLeave={() => setHoveredNav(null)}
            >
              {NAV_LINKS.filter((link) => link.label !== "Wishlist").map((link) => {
                const active = isNavLinkActive(link.to, location.pathname, location.search);
                const isCore = link.label === "Home" || link.label === "Shop" || link.label === "Reality";
                const showUnderline = hoveredNav ? hoveredNav === link.to : active;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onMouseEnter={() => setHoveredNav(link.to)}
                    onFocus={() => setHoveredNav(link.to)}
                    onBlur={() => setHoveredNav(null)}
                    className={`relative whitespace-nowrap py-1.5 transition-colors ${
                      isCore ? "inline-block" : "hidden lg:inline-block"
                    } ${active ? "text-[var(--fg)]" : "text-[var(--fg-soft)] hover:text-[var(--fg)]"}`}
                  >
                    {link.label}
                    {showUnderline ? (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }}
                        className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#FF4D14]"
                      />
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-cursor
              aria-label="Search"
              onClick={openSearch}
              className="flex h-9 items-center justify-center rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] max-lg:w-9 lg:w-36 lg:justify-between lg:px-3 xl:w-44"
            >
              <span className="hidden text-xs text-[var(--fg-muted)] lg:inline">Search</span>
              <Search size={14} aria-hidden="true" />
            </button>

            <Link
              to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
              data-cursor
              aria-label={customerAuth.isSignedIn ? "Your account" : "Sign in or create an account"}
              title={customerAuth.isSignedIn ? "Your account" : "Sign in"}
              className="hidden h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] sm:flex"
            >
              <UserRound size={15} aria-hidden="true" />
            </Link>

            <Link
              to="/wishlist"
              data-cursor
              aria-label="Wishlist"
              className="relative flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] max-[359px]:hidden"
            >
              <Heart size={15} aria-hidden="true" />
              {wishlistCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#171512] px-1 font-mono text-[10px] font-semibold leading-none text-[#F0EDE1]">
                  <MotionNumber value={wishlistCount} variant="badge" grouping={false} />
                </span>
              ) : null}
            </Link>

            <ThemeToggle
              iconSize={15}
              className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)]"
            />

            <button
              type="button"
              data-cursor
              aria-label="Bag"
              onClick={toggleCart}
              className="relative flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] px-2.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--fg-line-strong)] sm:px-3"
            >
              <span className="hidden sm:inline">Bag</span>
              <ShoppingBag size={14} aria-hidden="true" />
              {cartCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF4D14] px-1 font-mono text-[10px] font-bold leading-none text-[#171512]">
                  <MotionNumber value={cartCount} variant="badge" grouping={false} />
                </span>
              ) : null}
              <AnimatePresence>
                {bagPulseKey > 0 && !reduceMotion ? (
                  <motion.span
                    key={bagPulseKey}
                    aria-hidden="true"
                    initial={{ opacity: 1, y: 0, scale: 0.9 }}
                    animate={{ opacity: 0, y: -22, scale: 1.05 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: "easeOut" }}
                    className="pointer-events-none absolute -top-3 right-0 font-mono text-[11px] font-bold text-[#C2360A]"
                  >
                    +1
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </button>

            <button
              type="button"
              data-cursor
              aria-label="Menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-dialog"
              onClick={() => {
                navigatingCloseRef.current = false;
                setMobileOpen((prev) => !prev);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg-icon)] transition-colors hover:border-[var(--fg-line-strong)] lg:hidden"
            >
              <MenuIcon open={mobileOpen} size={16} />
            </button>
          </div>
        </div>
        {!reduceMotion ? (
          <motion.div
            aria-hidden="true"
            style={{ scaleX: scrollYProgress }}
            className="h-[2px] w-full origin-left bg-[#FF4D14]"
          />
        ) : null}
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            key="mobile-nav-backdrop"
            className="mono-backdrop fixed inset-0 z-[997] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0.12 } : undefined}
            onClick={() => setMobileOpen(false)}
          />
        ) : null}
        {mobileOpen ? (
          <motion.div
            key="mobile-nav-dialog"
            ref={dialogRef}
            id="mobile-navigation-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onKeyDown={(event) => handleDialogKeyDown(event, () => setMobileOpen(false))}
            className="mono-surface-modal fixed inset-x-4 top-4 z-[998] rounded-[6px] p-6 lg:hidden"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={reduceMotion ? { duration: 0.12 } : { duration: 0.2 }}
          >
            <div className="flex items-center justify-between border-b border-[var(--fg-line)] pb-4">
              <span className="inline-flex items-center gap-1 font-display text-lg font-bold text-[var(--fg)]">
                <span>FSOCIETY</span>
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#FF4D14]" />
              </span>
              <button
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--fg-line)] text-[var(--fg-icon)] hover:border-[var(--fg-line-strong)]"
              >
                <MenuIcon open size={18} />
              </button>
            </div>
            <nav className="mt-5 flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = isNavLinkActive(link.to, location.pathname, location.search);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => {
                      navigatingCloseRef.current = true;
                      setMobileOpen(false);
                    }}
                    className={`flex min-h-11 items-center border-b border-[var(--fg-line)] font-display text-lg font-semibold transition-colors ${
                      active ? "text-[var(--fg-accent)]" : "text-[var(--fg)] hover:text-[var(--fg-accent)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <NavLink
                to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
                onClick={() => {
                  navigatingCloseRef.current = true;
                  setMobileOpen(false);
                }}
                className={({ isActive }) =>
                  `flex min-h-11 items-center font-display text-lg font-semibold transition-colors ${
                    isActive ? "text-[var(--fg-accent)]" : "text-[var(--fg)]"
                  }`
                }
              >
                {customerAuth.isSignedIn ? "Account" : "Sign in"}
              </NavLink>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
