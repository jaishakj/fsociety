import type { Category, ProductFilters } from "@/types/product";
import { OriginDropdown } from "@/components/ui/origin-dropdown";
import { AnimatedTabList } from "@/components/interactions/AnimatedTabs";
import { ElasticScrollArea } from "@/components/interactions/ElasticScrollArea";

export interface ExtendedShopFilters extends ProductFilters {
  inStockOnly?: boolean;
  color?: string;
}

const COLOR_CHIPS = ["Black", "Red", "Green", "Blue", "Pink"] as const;

interface FilterRailProps {
  categories: Category[];
  filters: ExtendedShopFilters;
  onChange: (filters: ExtendedShopFilters) => void;
}

export function FilterRail({ categories, filters, onChange }: FilterRailProps) {
  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "price_asc", label: "Price: Low to High" },
    { value: "price_desc", label: "Price: High to Low" },
  ] as const;
  const selectedSort =
    sortOptions.find((option) => option.value === (filters.sort ?? "newest")) ?? sortOptions[0];
  const categoryTabs = [
    { id: "all", label: "All" },
    ...categories.map((category) => ({ id: category.slug, label: category.name })),
  ];

  const hasActiveRefinements = Boolean(
    filters.min_price ||
      filters.max_price ||
      filters.inStockOnly ||
      filters.color ||
      filters.q ||
      filters.category,
  );

  return (
    <aside
      aria-label="Product filters"
      className="rounded-2xl border border-white/10 bg-[var(--color-panel)] p-4 text-sm text-[var(--color-steel)]"
    >
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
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
        <span className="mr-1">Price range</span>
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
          className="min-h-11 w-24 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-[var(--color-paper)] placeholder:text-[var(--color-steel)]"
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
          className="min-h-11 w-24 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-[var(--color-paper)] placeholder:text-[var(--color-steel)]"
        />

        <button
          type="button"
          data-cursor
          aria-pressed={Boolean(filters.inStockOnly)}
          onClick={() => onChange({ ...filters, inStockOnly: !filters.inStockOnly, page: 1 })}
          className={`min-h-11 rounded-full border px-3.5 text-xs transition-colors ${
            filters.inStockOnly
              ? "border-[var(--color-signal)] bg-[var(--color-signal)]/10 text-[var(--color-signal)]"
              : "border-white/10 text-[var(--color-steel)] hover:bg-white/5"
          }`}
        >
          In stock only
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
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
                className={`min-h-9 rounded-full border px-3 text-xs transition-colors ${
                  active
                    ? "border-[var(--color-signal)] bg-[var(--color-signal)]/10 text-[var(--color-signal)]"
                    : "border-white/10 text-[var(--color-steel)] hover:bg-white/5"
                }`}
              >
                {color}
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
            className="ml-auto min-h-11 rounded-full px-3 text-xs text-[var(--color-signal)] hover:bg-white/5"
          >
            Clear all
          </button>
        ) : null}
      </div>
    </aside>
  );
}
