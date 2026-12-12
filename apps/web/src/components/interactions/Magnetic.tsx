import type { ReactNode } from "react";

import { useMagneticButton } from "@/hooks/useMagneticButton";
import { cn } from "@/lib/utils";

/**
 * Wraps a CTA in a constrained magnetic field. Touch and reduced-motion users
 * receive the untouched child.
 */
export function Magnetic({
  children,
  strength = 7,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const { ref, handlers } = useMagneticButton<HTMLDivElement>({ strength });
  return (
    <div
      ref={ref}
      {...handlers}
      className={cn("inline-flex transition-transform duration-200 ease-out", className)}
      style={{ willChange: "transform" }}
    >
      {children}
    </div>
  );
}
