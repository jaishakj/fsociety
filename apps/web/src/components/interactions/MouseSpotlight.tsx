import { cn } from "@/lib/utils";

/** Overlay rendered inside an element wired with `useMouseSpotlight`. */
export function MouseSpotlight({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 rounded-[inherit]", className)}
      style={{
        opacity: "var(--spot-opacity, 0)",
        transition: "opacity 260ms ease",
        background:
          "radial-gradient(220px circle at var(--spot-x, 50%) var(--spot-y, 50%), color-mix(in srgb, var(--color-signal) 11%, transparent), transparent 68%)",
      }}
    />
  );
}
