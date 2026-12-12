import type { HTMLAttributes, ReactNode } from "react";

import { useElasticOverscroll } from "@/hooks/useElasticOverscroll";
import { cn } from "@/lib/utils";

type ElasticScrollAreaProps = HTMLAttributes<HTMLDivElement> & {
  axis?: "x" | "y";
  contentClassName?: string;
  children: ReactNode;
};

/**
 * Wraps native overflow scrolling with elastic edge resistance on touch.
 * The inner wrapper is the only element that transforms, so scroll position,
 * snap points and keyboard scrolling keep working normally.
 */
export function ElasticScrollArea({
  axis = "y",
  className,
  contentClassName,
  children,
  ...rest
}: ElasticScrollAreaProps) {
  const { scrollRef, contentRef } = useElasticOverscroll<HTMLDivElement>(axis);

  return (
    <div ref={scrollRef} className={className} {...rest}>
      <div ref={contentRef} className={cn("elastic-content", contentClassName)}>
        {children}
      </div>
    </div>
  );
}
