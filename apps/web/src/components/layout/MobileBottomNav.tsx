import { motion } from "motion/react";
import { Home, ShoppingBag, Sparkles, Store } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { isBottomBarHiddenRoute } from "@/components/layout/NavBar";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useCartStore } from "@/stores/cartStore";
import { useNavUiStore } from "@/stores/navUiStore";

const BAR_EASE = [0.22, 1, 0.36, 1] as const;

type TabKey = "home" | "shop" | "reality" | "bag";

function getActiveTab(pathname: string, cartOpen: boolean): TabKey {
  if (cartOpen) return "bag";
  if (pathname === "/") return "home";
  if (pathname.startsWith("/shop") || pathname.startsWith("/product")) return "shop";
  if (pathname.startsWith("/reality")) return "reality";
  return "home";
}

export function MobileBottomNav() {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const cartCount = useCartStore((state) => state.totalCount());
  const cartOpen = useCartStore((state) => state.isOpen);
  const toggleCart = useCartStore((state) => state.toggle);
  const productBar = useNavUiStore((state) => state.productBar);

  if (isBottomBarHiddenRoute(location.pathname)) return null;

  const isProductRoute = location.pathname.startsWith("/product/") && productBar !== null;
  const activeTab = getActiveTab(location.pathname, cartOpen);

  const items: Array<{
    key: TabKey;
    label: string;
    to?: string;
    onClick?: () => void;
    icon: typeof Home;
  }> = [
    { key: "home", label: "Home", to: "/", icon: Home },
    { key: "shop", label: "Shop", to: "/shop", icon: Store },
    { key: "reality", label: "Reality", to: "/reality", icon: Sparkles },
    { key: "bag", label: "Bag", onClick: toggleCart, icon: ShoppingBag },
  ];

  return (
    <nav
      aria-label={isProductRoute ? "Product purchase bar" : "Mobile navigation"}
      className="surface-paper fixed inset-x-0 bottom-0 z-40 min-h-[58px] border-t border-[var(--fg-line)] pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
    >
      {isProductRoute && productBar ? (
        <motion.div
          key="product-action-bar"
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduceMotion ? { duration: 0.01 } : { duration: 0.18, ease: BAR_EASE }
          }
          className="mx-auto flex min-h-[48px] max-w-lg items-center gap-2.5 px-4 pt-0.5"
        >
          <div className="min-w-0 shrink-0">
            <p className="font-mono text-sm font-semibold tabular-nums text-[var(--fg)]">
              {productBar.priceLabel}
            </p>
            <p className="font-mono text-[11px] text-[var(--fg-muted)]">
              {productBar.outOfStock
                ? "Out of stock"
                : productBar.selectedSize
                  ? `Size ${productBar.selectedSize}`
                  : productBar.requiresSize
                    ? "Pick size"
                    : "In stock"}
            </p>
          </div>

          <button
            type="button"
            disabled={productBar.outOfStock}
            onClick={productBar.onAdd}
            className="flex min-h-11 flex-1 items-center justify-center rounded-[4px] bg-[#FF4D14] px-4 text-sm font-semibold text-[#171512] transition-colors hover:bg-[#E03E09] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {productBar.outOfStock
              ? "Out of stock"
              : productBar.added
                ? "Added to bag"
                : productBar.requiresSize && !productBar.selectedSize
                  ? "Select size & add"
                  : "Add to bag"}
          </button>

          <button
            type="button"
            aria-label={cartCount > 0 ? `Open bag, ${cartCount} items` : "Open bag"}
            onClick={toggleCart}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[var(--fg-line-strong)] bg-[var(--surface-card)] text-[var(--fg)]"
          >
            <ShoppingBag size={18} aria-hidden="true" />
            {cartCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF4D14] px-1 font-mono text-[10px] font-bold leading-none tabular-nums text-[#171512]">
                {cartCount}
              </span>
            ) : null}
          </button>
        </motion.div>
      ) : (
        <motion.ul
          key="mobile-tab-bar"
          initial={reduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduceMotion ? { duration: 0.01 } : { duration: 0.18, ease: BAR_EASE }
          }
          className="mx-auto grid min-h-[48px] max-w-lg grid-cols-4 items-center px-2"
        >
            {items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              const inner = (
                <>
                  {active ? (
                    <motion.span
                      layoutId="mobile-bottom-active-pill"
                      aria-hidden="true"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: 0.28, ease: BAR_EASE }
                      }
                      className="absolute inset-x-1.5 inset-y-0.5 rounded-[4px] bg-[#FF4D14]"
                    />
                  ) : null}
                  <span
                    className={`relative z-10 flex flex-col items-center justify-center gap-0.5 ${
                      active ? "text-[#171512]" : "text-[var(--fg)]"
                    }`}
                  >
                    <span className="relative">
                      <Icon size={18} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                      {item.key === "bag" && cartCount > 0 ? (
                        <span
                          className={`absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold leading-none tabular-nums ${
                            active
                              ? "bg-[#171512] text-[#F0EDE1]"
                              : "bg-[#FF4D14] text-[#171512]"
                          }`}
                        >
                          {cartCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[11px] font-semibold leading-none">{item.label}</span>
                  </span>
                </>
              );

              return (
                <li key={item.key}>
                  {item.to ? (
                    <Link
                      to={item.to}
                      aria-current={active ? "page" : undefined}
                      className="relative flex min-h-12 w-full items-center justify-center rounded-[4px]"
                    >
                      {inner}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-label={cartCount > 0 ? `Bag, ${cartCount} items` : "Bag"}
                      aria-expanded={cartOpen}
                      onClick={item.onClick}
                      className="relative flex min-h-12 w-full items-center justify-center rounded-[4px]"
                    >
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
        </motion.ul>
      )}
    </nav>
  );
}
