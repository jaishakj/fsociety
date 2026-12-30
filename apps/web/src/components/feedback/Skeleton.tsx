import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton", className)} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-[6px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-2.5 sm:p-3">
      <Skeleton className="aspect-[3/4] w-full rounded-[4px]" />
      <div className="mt-2.5 space-y-2">
        <Skeleton className="h-3 w-20 rounded-[2px]" />
        <Skeleton className="h-4 w-5/6 rounded-[2px]" />
        <Skeleton className="h-4 w-16 rounded-[2px]" />
      </div>
    </div>
  );
}

export function RealityCardSkeleton() {
  return (
    <div className="rounded-[4px] border border-[var(--fg-line)] bg-[var(--surface-card)] p-5">
      <Skeleton className="h-3 w-28 rounded-[2px]" />
      <Skeleton className="mt-3 h-5 w-4/5 rounded-[2px]" />
      <div className="mt-3 space-y-1.5">
        <Skeleton className="h-3.5 w-full rounded-[2px]" />
        <Skeleton className="h-3.5 w-11/12 rounded-[2px]" />
        <Skeleton className="h-3.5 w-2/3 rounded-[2px]" />
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-5 w-20 rounded-[4px]" />
        <Skeleton className="h-5 w-16 rounded-[4px]" />
      </div>
    </div>
  );
}

export function RealityGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <RealityCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({
  count = 6,
  className = "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3",
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={className}>
      {Array.from({ length: count }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div aria-hidden="true" className="relative py-10 pb-24 md:pb-24">
      <Skeleton className="mt-4 h-4 w-56 max-w-full rounded-[2px]" />
      <div className="mt-6 grid gap-8 md:grid-cols-12 md:items-start">
        <div className="md:col-span-7">
          <Skeleton className="aspect-[4/5] w-full rounded-[6px]" />
        </div>
        <div className="space-y-4 md:col-span-5">
          <Skeleton className="h-3.5 w-24 rounded-[2px]" />
          <Skeleton className="h-10 w-4/5 rounded-[2px]" />
          <Skeleton className="h-6 w-28 rounded-[2px]" />
          <Skeleton className="h-4 w-full rounded-[2px]" />
          <Skeleton className="h-4 w-11/12 rounded-[2px]" />
          <div className="flex flex-wrap gap-2 pt-3">
            <Skeleton className="h-10 w-12 rounded-[4px]" />
            <Skeleton className="h-10 w-12 rounded-[4px]" />
            <Skeleton className="h-10 w-12 rounded-[4px]" />
          </div>
          <Skeleton className="mt-3 h-11 w-full rounded-[4px]" />
        </div>
      </div>
    </div>
  );
}

export function SearchResultsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="space-y-1">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-h-16 items-center gap-3 p-2">
          <Skeleton className="h-12 w-10 shrink-0 rounded-lg" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function TextRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="space-y-2">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton
          key={index}
          className={cn("h-4", index === rows - 1 ? "w-3/5" : index % 2 === 0 ? "w-full" : "w-5/6")}
        />
      ))}
    </div>
  );
}
