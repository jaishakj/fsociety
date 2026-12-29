import { X } from "lucide-react";

import { AnimatedTabList } from "@/components/interactions/AnimatedTabs";
import { ElasticScrollArea } from "@/components/interactions/ElasticScrollArea";
import { OriginDropdown } from "@/components/ui/origin-dropdown";
import { formatCategoryLabel } from "@/lib/categoryLabels";
import { DRESS_SIZES } from "@/lib/productSizing";
import type { Category, ProductFilters } from "@/types/product";

export interface ExtendedShopFilters extends ProductFilters {
  inStockOnly?: boolean;
  color?: string;
  size?: string;
}

const COLOR_CHIPS = ["Black", "Red", "Green", "Blue", "Pink"] as const;

interface FilterRailProps {
  categories: Category[];
  categoryCounts?: Record<string, number>;
  filters: ExtendedShopFilters;
  onChange: (filters: ExtendedShopFilters) => void;
}

export function FilterRail({ categories, categoryCounts, filters, onChange }: FilterRailProps) {
  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "price_asc", label: "Price: Low to High" },
    { value: "price_desc", label: "Price: High to Low" },
  ] as const;
  const selectedSort =
    sortOptions.find((option) => option.value === (filters.sort ?? "newest")) ?? sortOptions[0];
  const categoryTabs = [
    { id: "all", label: "All", count: categoryCounts?.all },
    ...categories.map((category) => ({
      id: category.slug,
      label: formatCategoryLabel(category.name),
      count: categoryCounts?.[category.slug],
    })),
  ];

  const activeCategoryName = formatCategoryLabel(
    categories.find((c) => c.slug === filters.category)?.name ?? filters.category ?? "",
  );

  const activeChips: Array<{ id: string; label: string; onClear: () => void }> = [];
  if (filters.category) {
    activeChips.push({
      id: "category",
      label: `Category: ${activeCategoryName}`,
      onClear: () => onChange({ ...filters, category: undefined, page: 1 }),
    });
  }
  if (filters.size) {
    activeChips.push({
      id: "size",
      label: `Size: ${filters.size}`,
      onClear: () => onChange({ ...filters, size: undefined, page: 1 }),
    });
  }
  if (filters.color) {
    activeChips.push({
      id: "color",
      label: `Colour: ${filters.color}`,
      onClear: () => onChange({ ...filters, color: undefined, page: 1 }),
    });
  }
  if (filters.min_price != null || filters.max_price != null) {
    const rangeLabel =
      filters.min_price != null && filters.max_price != null
        ? `₹${filters.min_price}–₹${filters.max_price}`
        : filters.min_price != null
          ? `From ₹${filters.min_price}`
          : `Under ₹${filters.max_price}`;
    activeChips.push({
      id: "price",
      label: rangeLabel,
      onClear: () => onChange({ ...filters, min_price: undefined, max_price: undefined, page: 1 }),
    });
  }
  if (filters.inStockOnly) {
    activeChips.push({
      id: "stock",
      label: "In stock only",
      onClear: () => onChange({ ...filters, inStockOnly: false, page: 1 }),
    });
  }
  if (filters.q) {
    activeChips.push({
      id: "q",
      label: `Search: "${filters.q}"`,
      onClear: () => onChange({ ...filters, q: undefined, page: 1 }),
    });
  }

  const hasActiveRefinements = activeChips.length > 0;

  return (
    <aside
      aria-label="Product filters"
      className="rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-3.5 text-sm text-[var(--fg-muted)] sm:p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <ElasticScrollArea
          axis="x"
          className="mobile-filter-scroll -mx-4 max-w-[calc(100%+2rem)] overflow-x-auto px-4 pb-1 sm:mx-0 sm:max-w-full sm:overflow-visible sm:px-0 sm:pb-0"
          contentClassName="w-max sm:w-full"
        >
          <AnimatedTabList
            ariaLabel="Filter by category"
            layoutId="shop-category-indicator"
            value={filters.category ?? "all"}
            tabs={categoryTabs}
            className="w-max sm:w-full sm:flex-wrap"
            onChange={(id) =>
              onChange({ ...filters, category: id === "all" ? undefined : id, page: 1 })
            }
          />
        </ElasticScrollArea>
        <OriginDropdown
          side="bottom"
          align="end"
          triggerAriaLabel={`Sort products: ${selectedSort.label}`}
          trigger={<span>{selectedSort.label}</span>}
          className="sm:ml-auto"
          items={sortOptions.map((option) => ({
            id: option.value,
            label: option.label,
            selected: selectedSort.value === option.value,
            onSelect: () => onChange({ ...filters, sort: option.value as ProductFilters["sort"] }),
          }))}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <span className="mr-1 text-xs">Price</span>
        <input
          aria-label="Minimum price"
          type="number"
          min={0}
          placeholder="Min"
          data-cursor
          value={filters.min_price ?? ""}
          onChange={(e) =>
            onChange({
              ...filters,
              min_price: e.target.value ? Number(e.target.value) : undefined,
              page: 1,
            })
          }
          className="min-h-10 w-24 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus-visible:border-[var(--orange)]"
        />
        <span>&ndash;</span>
        <input
          aria-label="Maximum price"
          type="number"
          min={0}
          placeholder="Max"
          data-cursor
          value={filters.max_price ?? ""}
          onChange={(e) =>
            onChange({
              ...filters,
              max_price: e.target.value ? Number(e.target.value) : undefined,
              page: 1,
            })
          }
          className="min-h-10 w-24 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus-visible:border-[var(--orange)]"
        />

        <button
          type="button"
          data-cursor
          aria-pressed={Boolean(filters.inStockOnly)}
          onClick={() => onChange({ ...filters, inStockOnly: !filters.inStockOnly, page: 1 })}
          className={`min-h-10 rounded-[6px] border px-3.5 text-xs font-medium transition-colors ${
            filters.inStockOnly
              ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
              : "border-[var(--line)] bg-transparent text-[var(--ink-soft)] hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
          }`}
        >
          In stock only
        </button>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by colour">
          {COLOR_CHIPS.map((color) => {
            const active = filters.color?.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                data-cursor
                aria-pressed={active}
                onClick={() =>
                  onChange({ ...filters, color: active ? undefined : color.toLowerCase(), page: 1 })
                }
                className={`min-h-9 rounded-[6px] border px-3 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--line)] bg-transparent text-[var(--ink-soft)] hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
                }`}
              >
                {color}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <span className="mr-1 text-xs">Size</span>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by size">
          {DRESS_SIZES.map((size) => {
            const active = filters.size?.toUpperCase() === size;
            return (
              <button
                key={size}
                type="button"
                data-cursor
                aria-pressed={active}
                onClick={() =>
                  onChange({ ...filters, size: active ? undefined : size, page: 1 })
                }
                className={`min-h-9 min-w-10 rounded-[6px] border px-2.5 font-mono text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--line)] bg-transparent text-[var(--ink-soft)] hover:border-[var(--ink-soft)] hover:text-[var(--ink)]"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>

        {hasActiveRefinements ? (
          <button
            data-cursor
            type="button"
            onClick={() =>
              onChange({
                page: 1,
                sort: filters.sort ?? "newest",
              })
            }
            className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-[var(--orange)]/40 bg-[var(--orange-tint)] px-3.5 text-xs font-semibold text-[var(--orange-deep)] transition-colors hover:bg-[var(--orange)] hover:text-[#F7F4EA]"
          >
            <X size={12} aria-hidden="true" />
            <span>Clear all filters</span>
          </button>
        ) : null}
      </div>

      {activeChips.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3" aria-label="Active filters">
          {activeChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              data-cursor
              onClick={chip.onClear}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3 text-xs text-[var(--ink)] transition-colors hover:border-[var(--ink-soft)]"
            >
              <span>{chip.label}</span>
              <X size={11} className="text-[var(--color-steel)]" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
