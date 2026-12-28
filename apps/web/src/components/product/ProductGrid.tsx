import { StateMessage } from "@/components/ui/StateMessage";
import type { Product } from "@/types/product";

import { ProductCard } from "./ProductCard";

export function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        <div className="col-span-full">
          <StateMessage title="No products found." />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {products.map((product, index) => (
        <div key={product.id} className="min-w-0">
          <ProductCard product={product} priority={index < 4} />
        </div>
      ))}
    </div>
  );
}
