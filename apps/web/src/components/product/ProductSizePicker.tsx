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
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[var(--color-paper)] transition-colors hover:border-[var(--color-signal)] hover:text-[var(--color-signal)]"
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
            className={`flex min-h-12 min-w-12 items-center justify-center rounded-full border px-4 text-sm transition-colors ${
              value === size
                ? "border-[var(--color-signal)] bg-[var(--color-signal)]/10 text-[var(--color-signal)]"
                : "border-white/10 text-[var(--color-paper)] hover:bg-white/5"
            }`}
          >
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}
