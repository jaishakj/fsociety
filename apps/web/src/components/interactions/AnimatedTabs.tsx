import { motion } from "motion/react";
import { useEffect, useRef, type KeyboardEvent } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export type AnimatedTab = {
  id: string;
  label: string;
  count?: number;
};

/**
 * Accessible tablist with a single gliding highlight pill:
 * - role="tablist" / role="tab" / aria-selected
 * - ArrowLeft / ArrowRight / Home / End keyboard navigation
 * - Scrolls active tab into view inside overflowing tab strips
 * - Instant swap under prefers-reduced-motion
 */
export function AnimatedTabList({
  tabs,
  value,
  onChange,
  ariaLabel,
  layoutId,
  className,
  itemClassName,
}: {
  tabs: AnimatedTab[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  layoutId: string;
  className?: string;
  itemClassName?: string;
}) {
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeEl = tabRefs.current[value];
    if (!activeEl) return;
    if (typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [reduceMotion, value]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = -1;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === -1) return;

    event.preventDefault();
    const target = tabs[nextIndex];
    if (!target) return;
    onChange(target.id);
    tabRefs.current[target.id]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex flex-wrap gap-1.5", className)}
    >
      {tabs.map((tab, index) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex h-9 shrink-0 items-center justify-center rounded-[4px] border px-3 text-xs font-medium transition-colors",
              active
                ? "border-[var(--inverse-bg)] text-[var(--inverse-text)]"
                : "border-[var(--fg-line)] bg-transparent text-[var(--fg-soft)] hover:border-[var(--fg-line-strong)] hover:text-[var(--fg)]",
              itemClassName,
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                aria-hidden="true"
                className="absolute inset-0 rounded-[3px] bg-[var(--inverse-bg)]"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
                }
              />
            ) : null}
            <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
              <span>{tab.label}</span>
              {typeof tab.count === "number" ? (
                <span
                  className={cn(
                    "inline-flex min-w-[18px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold leading-[16px] tabular-nums",
                    active
                      ? "bg-[#FF4D14] text-[#171512]"
                      : "bg-[var(--surface-well)] text-[var(--fg-muted)]",
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
