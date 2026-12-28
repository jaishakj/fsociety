import { Ruler } from "lucide-react";

import type { ProductSize } from "@/lib/productSizing";

interface ProductSizePickerProps {
  sizes: readonly ProductSize[];
  value: ProductSize | null;
  onChange: (size: ProductSize) => void;
  onOpenSizeChart?: () => void;
}

export function ProductSizePicker({
  sizes,
  value,
  onChange,
  onOpenSizeChart,
}: ProductSizePickerProps) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--fg-muted)]">Choose a size</p>
        {onOpenSizeChart ? (
          <button
            type="button"
            data-cursor
            onClick={onOpenSizeChart}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--fg-line-strong)] bg-[var(--surface-card)] px-3 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--fg)] hover:bg-[var(--surface-well)]"
          >
            <Ruler size={13} aria-hidden="true" />
            <span>Size chart</span>
          </button>
        ) : null}
      </div>
      <div role="group" aria-label="Available sizes" className="flex flex-wrap gap-2">
        {sizes.map((size) => {
          const selected = value === size;
          return (
            <button
              key={size}
              type="button"
              data-cursor
              aria-pressed={selected}
              onClick={() => onChange(size)}
              className={`flex min-h-11 min-w-12 items-center justify-center rounded-[6px] border px-3.5 font-mono text-sm font-semibold transition-all duration-150 ${
                selected
                  ? "border-[var(--inverse-bg)] bg-[var(--inverse-bg)] text-[var(--inverse-text)] scale-[1.03]"
                  : "border-[var(--fg-line)] bg-[var(--surface-card)] text-[var(--fg)] hover:border-[var(--fg-line-strong)]"
              }`}
            >
              {size}
            </button>
          );
        })}
      </div>
    </div>
  );
}
