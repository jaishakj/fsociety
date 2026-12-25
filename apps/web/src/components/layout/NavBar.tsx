import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart, Search, ShoppingBag, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useCartStore } from "@/stores/cartStore";
import { useSearchStore } from "@/stores/searchStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { useCustomerAuth } from "@/auth/customerAuth";
import { SantaCap } from "@/components/christmas/ChristmasAssets";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { MenuIcon } from "@/components/shared/MorphIcons";
import { isChristmasActive } from "@/config/christmasTheme";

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
  const [scrolled, setScrolled] = useState(false);
  const navigatingCloseRef = useRef(false);
  const location = useLocation();

  const dialogRef = useDialogFocusRestore<HTMLDivElement>(
    mobileOpen,
    () => !navigatingCloseRef.current,
  );

  useEffect(() => {
    navigatingCloseRef.current = true;
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const glassClass = `osklen-glass${scrolled ? " osklen-glass--scrolled" : ""}`;
  const christmas = isChristmasActive();

  return (
    <>
      <header className="pointer-events-none sticky top-3 z-40 mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 sm:px-2">
        {/* Left split frosted capsule: brand + primary nav (with Reality one click away) */}
        <div className={`pointer-events-auto flex min-w-0 items-center gap-1 rounded-lg px-2.5 py-1 sm:px-3 ${glassClass}`}>
          <Link
            to="/"
            data-cursor
            className="group relative shrink-0 whitespace-nowrap px-1 py-1.5 font-display text-sm font-semibold tracking-tight text-[var(--glass-ink)] sm:text-[15px]"
          >
            {christmas ? (
              <SantaCap
                size={18}
                animated
                className="absolute -left-1 -top-2 -rotate-12"
              />
            ) : null}
            FSOCIETY
          </Link>

          <span aria-hidden="true" className="mx-1.5 hidden h-3.5 w-px bg-[var(--glass-ink)]/20 lg:inline-block" />

          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 text-[12px] font-medium lg:flex xl:gap-1">
            {NAV_LINKS.filter((link) => link.label !== "Wishlist").map((link) => {
              const active = isNavLinkActive(link.to, location.pathname, location.search);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  data-cursor
                  className={`whitespace-nowrap rounded-md px-2 py-1.5 transition-colors hover:bg-[var(--glass-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] xl:px-2.5 ${
                    active
                      ? "bg-[var(--glass-active)] text-[var(--glass-ink)]"
                      : "text-[var(--glass-ink)]/78 hover:text-[var(--glass-ink)]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right split frosted controls: Search bar + Account + Wishlist + Theme + Bag */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          {/* Search pill — full input look on desktop, compact icon button on mobile */}
          <button
            type="button"
            data-cursor
            aria-label="Search"
            onClick={openSearch}
            className={`flex h-9 items-center justify-center rounded-lg text-[var(--glass-ink)] transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] max-lg:w-9 lg:w-36 lg:justify-between lg:px-3 xl:w-48 ${glassClass}`}
          >
            <span className="hidden text-[12px] font-medium text-[var(--glass-ink)]/75 lg:inline">
              Search
            </span>
            <Search size={15} aria-hidden="true" />
          </button>

          {/* Account chip */}
          <Link
            to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
            data-cursor
            aria-label={customerAuth.isSignedIn ? "Your account" : "Sign in or create an account"}
            title={customerAuth.isSignedIn ? "Your account" : "Sign in"}
            className={`hidden h-9 w-9 items-center justify-center rounded-lg text-[var(--glass-ink)] transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] sm:flex ${glassClass}`}
          >
            <UserRound size={15} aria-hidden="true" />
          </Link>

          {/* Wishlist chip */}
          <Link
            to="/wishlist"
            data-cursor
            aria-label="Wishlist"
            className={`relative flex h-9 w-9 items-center justify-center rounded-lg text-[var(--glass-ink)] transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] max-[359px]:hidden ${glassClass}`}
          >
            <Heart size={15} aria-hidden="true" />
            {wishlistCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-signal)] px-1 text-xs font-semibold tabular-nums text-white">
                {wishlistCount}
              </span>
            ) : null}
          </Link>

          {/* Theme toggle chip */}
          <ThemeToggle
            iconSize={15}
            className={`relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg text-[var(--glass-ink)] transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] ${glassClass}`}
          />

          {/* Bag pill */}
          <button
            type="button"
            data-cursor
            aria-label="Bag"
            onClick={toggleCart}
            className={`relative flex h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium text-[var(--glass-ink)] transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] sm:px-3 ${glassClass}`}
          >
            <span className="hidden sm:inline">Bag</span>
            <ShoppingBag size={15} aria-hidden="true" />
            {cartCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-signal)] px-1 text-xs font-semibold tabular-nums text-white">
                {cartCount}
              </span>
            ) : null}
          </button>

          {/* Mobile menu chip */}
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
            className={`flex h-9 w-9 items-center justify-center rounded-lg text-[var(--glass-ink)] transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] lg:hidden ${glassClass}`}
          >
            <MenuIcon open={mobileOpen} size={16} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            key="mobile-nav-backdrop"
            className="apple-glass-backdrop fixed inset-0 z-[997] lg:hidden"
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
            className="apple-glass-modal fixed inset-x-4 top-4 z-[998] rounded-3xl p-6 lg:hidden"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            transition={reduceMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.3 }}
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-lg text-[var(--color-paper)]">FSOCIETY</span>
              <button data-cursor aria-label="Close menu" onClick={() => setMobileOpen(false)} className="flex min-h-12 min-w-12 items-center justify-center rounded-full text-[var(--color-steel)] hover:bg-white/5">
                <MenuIcon open size={20} />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-2">
              {NAV_LINKS.map((link) => {
                const active = isNavLinkActive(link.to, location.pathname, location.search);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    data-cursor
                    onClick={() => {
                      navigatingCloseRef.current = true;
                      setMobileOpen(false);
                    }}
                    className={`flex min-h-11 items-center font-display text-xl transition-colors ${active ? "text-[var(--color-signal)]" : "text-[var(--color-paper)]"}`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <NavLink
                to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
                data-cursor
                onClick={() => {
                  navigatingCloseRef.current = true;
                  setMobileOpen(false);
                }}
                className={({ isActive }) => `flex min-h-12 items-center font-display text-2xl transition-colors ${isActive ? "text-[var(--color-signal)]" : "text-[var(--color-paper)]"}`}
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
