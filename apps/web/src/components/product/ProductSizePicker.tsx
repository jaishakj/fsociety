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
        <p className="text-sm text-[var(--color-steel)]">Choose a size</p>
        {onOpenSizeChart ? (
          <button
            type="button"
            data-cursor
            onClick={onOpenSizeChart}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-[var(--line)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)]"
          >
            <Ruler size={13} aria-hidden="true" />
            <span>Size chart &amp; body anatomy</span>
          </button>
        ) : null}
      </div>
      <div role="group" aria-label="Available sizes" className="flex flex-wrap gap-2">
        {sizes.map((size) => (
          <button
            key={size}
            type="button"
            data-cursor
            aria-pressed={value === size}
            onClick={() => onChange(size)}
            className={`flex min-h-12 min-w-12 items-center justify-center rounded-[6px] border px-4 font-mono text-sm font-medium transition-colors ${
              value === size
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                : "border-[var(--line)] bg-[var(--paper-raised)] text-[var(--ink)] hover:border-[var(--ink-soft)]"
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}
