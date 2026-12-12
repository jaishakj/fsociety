import { AnimatePresence, motion } from "motion/react";

import { enterTransition } from "@/animations/presets";
import { StateMessage } from "@/components/ui/StateMessage";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Product } from "@/types/product";

import { ProductCard } from "./ProductCard";

export function ProductGrid({ products }: { products: Product[] }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div layout={!reduceMotion} className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
      <AnimatePresence initial={false} mode="popLayout">
        {products.map((product) => (
          <motion.div
            key={product.id}
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={reduceMotion ? { duration: 0.12 } : enterTransition}
            className="min-w-0"
          >
            <ProductCard product={product} />
          </motion.div>
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {products.length === 0 ? (
          <motion.div
            key="empty"
            className="col-span-full"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0.12 } : { ...enterTransition, delay: 0.12 }}
          >
            <StateMessage title="No products found." />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
