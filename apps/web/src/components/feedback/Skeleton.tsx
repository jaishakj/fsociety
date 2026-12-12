import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton", className)} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-3 sm:p-4">
      <Skeleton className="aspect-[3/4] w-full rounded-2xl" />
      <div className="mt-3 flex items-center justify-between gap-3 sm:mt-4">
        <Skeleton className="h-4 w-2/3 max-w-40" />
        <Skeleton className="h-7 w-16 shrink-0 rounded-full" />
      </div>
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
      <Skeleton className="mt-4 h-4 w-56 max-w-full" />
      <div className="mt-6 grid gap-8 md:grid-cols-2 md:items-center">
        <Skeleton className="aspect-[4/5] w-full rounded-[28px]" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-12 w-4/5" />
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex flex-wrap gap-3 pt-4">
            <Skeleton className="h-12 w-36 rounded-full" />
            <Skeleton className="h-12 w-12 rounded-full" />
            <Skeleton className="h-12 w-24 rounded-full" />
          </div>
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
