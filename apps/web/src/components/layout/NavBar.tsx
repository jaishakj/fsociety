import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--paper)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link
              to="/"
              data-cursor
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-display text-lg font-semibold tracking-tight text-[var(--ink)]"
            >
              <span>FSOCIETY</span>
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--orange)]" />
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-4 text-xs font-medium lg:flex">
              {NAV_LINKS.filter((link) => link.label !== "Wishlist").map((link) => {
                const active = isNavLinkActive(link.to, location.pathname, location.search);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    data-cursor
                    className={`relative whitespace-nowrap py-1 transition-colors ${
                      active
                        ? "text-[var(--ink)] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:bg-[var(--orange)]"
                        : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {link.label}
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
              className="flex h-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--paper-raised)] text-[var(--ink-soft)] transition-colors hover:border-[var(--ink-soft)] hover:text-[var(--ink)] max-lg:w-9 lg:w-36 lg:justify-between lg:px-3 xl:w-44"
            >
              <span className="hidden text-xs lg:inline">Search</span>
              <Search size={14} aria-hidden="true" />
            </button>

            <Link
              to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
              data-cursor
              aria-label={customerAuth.isSignedIn ? "Your account" : "Sign in or create an account"}
              title={customerAuth.isSignedIn ? "Your account" : "Sign in"}
              className="hidden h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--paper-raised)] text-[var(--ink-soft)] transition-colors hover:border-[var(--ink-soft)] hover:text-[var(--ink)] sm:flex"
            >
              <UserRound size={15} aria-hidden="true" />
            </Link>

            <Link
              to="/wishlist"
              data-cursor
              aria-label="Wishlist"
              className="relative flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--paper-raised)] text-[var(--ink-soft)] transition-colors hover:border-[var(--ink-soft)] hover:text-[var(--ink)] max-[359px]:hidden"
            >
              <Heart size={15} aria-hidden="true" />
              {wishlistCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ink)] px-1 font-mono text-[10px] font-semibold leading-none text-[var(--paper)]">
                  <MotionNumber value={wishlistCount} variant="badge" grouping={false} />
                </span>
              ) : null}
            </Link>

            <ThemeToggle
              iconSize={15}
              className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[6px] border border-[var(--border)] bg-[var(--paper-raised)] text-[var(--ink-soft)] transition-colors hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
            />

            <button
              type="button"
              data-cursor
              aria-label="Bag"
              onClick={toggleCart}
              className="relative flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] border border-[var(--border)] bg-[var(--paper-raised)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)] sm:px-3"
            >
              <span className="hidden sm:inline">Bag</span>
              <ShoppingBag size={14} aria-hidden="true" />
              {cartCount > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--orange)] px-1 font-mono text-[10px] font-semibold leading-none text-[#F7F4EA]">
                  <MotionNumber value={cartCount} variant="badge" grouping={false} />
                </span>
              ) : null}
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
              className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--paper-raised)] text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)] lg:hidden"
            >
              <MenuIcon open={mobileOpen} size={16} />
            </button>
          </div>
        </div>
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
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <span className="inline-flex items-center gap-1 font-display text-lg text-[var(--ink)]">
                <span>FSOCIETY</span>
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--orange)]" />
              </span>
              <button
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--border)] text-[var(--ink-soft)] hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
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
                    className={`flex min-h-11 items-center border-b border-[var(--border)]/70 font-display text-xl transition-colors ${
                      active ? "text-[var(--orange-deep)]" : "text-[var(--ink)] hover:text-[var(--orange-deep)]"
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
                  `flex min-h-11 items-center font-display text-xl transition-colors ${
                    isActive ? "text-[var(--orange-deep)]" : "text-[var(--ink)]"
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
