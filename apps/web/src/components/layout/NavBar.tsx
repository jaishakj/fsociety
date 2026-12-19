import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart, Instagram, Search, ShoppingBag, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useCartStore } from "@/stores/cartStore";
import { useSearchStore } from "@/stores/searchStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { useCustomerAuth } from "@/auth/customerAuth";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { MenuIcon } from "@/components/shared/MorphIcons";
import { storeMeta } from "@/config/storeMeta";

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
      <header className="sticky top-4 z-40 mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full border border-white/10 bg-[var(--color-panel)]/95 px-3 py-3 shadow-[0_8px_28px_rgba(0,0,0,0.42)] backdrop-blur-md sm:px-6">
        <Link to="/" data-cursor className="shrink-0 whitespace-nowrap font-display text-base tracking-tight text-[var(--color-paper)] sm:text-lg">
          FSOCIETY
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-2.5 text-xs text-[var(--color-steel)] lg:flex xl:gap-5 xl:text-sm">
          {NAV_LINKS.filter((link) => link.label !== "Wishlist").map((link) => {
            const active = isNavLinkActive(link.to, location.pathname, location.search);
            return (
              <Link
                key={link.to}
                to={link.to}
                data-cursor
                className={`whitespace-nowrap rounded-full px-1 py-2 transition-colors hover:text-[var(--color-paper)] ${active ? "text-[var(--color-signal)]" : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 text-[var(--color-paper)] sm:gap-1 md:gap-2">
          <button data-cursor aria-label="Search" onClick={openSearch} className="flex min-h-12 min-w-10 items-center justify-center rounded-full hover:bg-white/5 sm:min-w-12">
            <Search size={18} />
          </button>
          <Link
            to="/wishlist"
            data-cursor
            aria-label="Wishlist"
            className="relative flex min-h-12 min-w-10 items-center justify-center rounded-full hover:bg-white/5 max-[359px]:hidden sm:min-w-12"
          >
            <Heart size={18} />
            {wishlistCount > 0 ? (
              <span className="absolute right-0.5 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-signal)] text-[9px] font-bold text-[var(--color-void)] sm:-right-1 sm:-top-1">
                {wishlistCount}
              </span>
            ) : null}
          </Link>
          <button
            data-cursor
            aria-label="Bag"
            onClick={toggleCart}
            className="relative flex min-h-12 min-w-10 items-center justify-center rounded-full hover:bg-white/5 sm:min-w-12"
          >
            <ShoppingBag size={18} />
            {cartCount > 0 ? (
              <span className="absolute right-0.5 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-signal)] text-[9px] font-bold text-[var(--color-void)] sm:-right-1 sm:-top-1">
                {cartCount}
              </span>
            ) : null}
          </button>
          <Link
            to={customerAuth.isSignedIn ? "/account" : "/sign-in"}
            data-cursor
            aria-label={customerAuth.isSignedIn ? "Your account" : "Sign in or create an account"}
            title={customerAuth.isSignedIn ? "Your account" : "Sign in"}
            className="hidden min-h-12 min-w-12 items-center justify-center rounded-full hover:bg-white/5 sm:flex"
          >
            <UserRound size={18} />
          </Link>
          <ThemeToggle />
          <a
            href={storeMeta.instagramUrl}
            target="_blank"
            rel="noreferrer"
            data-cursor
            aria-label={`Instagram ${storeMeta.instagramHandle}`}
            className="hidden min-h-12 min-w-12 items-center justify-center rounded-full hover:bg-white/5 md:inline-flex"
          >
            <Instagram size={18} />
          </a>
          <button
            data-cursor
            aria-label="Menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-dialog"
            onClick={() => {
              navigatingCloseRef.current = false;
              setMobileOpen((prev) => !prev);
            }}
            className="flex min-h-12 min-w-10 items-center justify-center rounded-full text-[var(--color-paper)] hover:bg-white/5 sm:min-w-12 lg:hidden"
          >
            <MenuIcon open={mobileOpen} size={18} />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            key="mobile-nav-backdrop"
            className="fixed inset-0 z-[997] bg-black/60 lg:hidden"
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
            className="fixed inset-x-4 top-4 z-[998] rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 lg:hidden"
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
