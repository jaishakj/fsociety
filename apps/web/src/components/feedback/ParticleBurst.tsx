import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";

type ParticleBurstOptions = {
  x: number;
  y: number;
  count?: number;
  colors?: string[];
  spread?: number;
};

type ParticleBurstValue = {
  burst: (options: ParticleBurstOptions) => void;
};

type Particle = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
};

const DEFAULT_COLORS = ["#ff2e43", "#ffe6a2", "#edede8"];

const ParticleBurstContext = createContext<ParticleBurstValue>({ burst: () => {} });

/**
 * Tiny, short-lived particles for successful completion events. The layer is
 * single and fixed; particles are capped and removed on animation end so no
 * DOM or timer growth accumulates.
 */
export function ParticleBurstProvider({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const [particles, setParticles] = useState<Particle[]>([]);
  const nextIdRef = useRef(0);

  const remove = useCallback((id: number) => {
    setParticles((current) => current.filter((particle) => particle.id !== id));
  }, []);

  const burst = useCallback(
    ({ x, y, count = 9, colors = DEFAULT_COLORS, spread = 46 }: ParticleBurstOptions) => {
      if (reduceMotion) return;
      const total = Math.max(1, Math.min(count, 14));
      const next = Array.from({ length: total }, (_, index) => {
        const angle = (Math.PI * 2 * index) / total + Math.random() * 0.5;
        const distance = spread * (0.55 + Math.random() * 0.65);
        return {
          id: nextIdRef.current++,
          x,
          y,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance + 10,
          size: 3 + Math.random() * 4,
          color: colors[index % colors.length],
          duration: 420 + Math.random() * 340,
          delay: Math.random() * 60,
        } satisfies Particle;
      });
      setParticles((current) => [...current.slice(-24), ...next]);
    },
    [reduceMotion],
  );

  const value = useMemo(() => ({ burst }), [burst]);

  return (
    <ParticleBurstContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-0 z-[1000]" aria-hidden="true">
        {particles.map((particle) => (
          <span
            key={particle.id}
            className="particle"
            style={
              {
                "--particle-size": `${particle.size}px`,
                "--particle-color": particle.color,
                "--particle-origin-x": `${particle.x}px`,
                "--particle-origin-y": `${particle.y}px`,
                "--particle-dx": `${particle.dx}px`,
                "--particle-dy": `${particle.dy}px`,
                "--particle-duration": `${particle.duration}ms`,
                animationDelay: `${particle.delay}ms`,
              } as CSSProperties
            }
            onAnimationEnd={() => remove(particle.id)}
          />
        ))}
      </div>
    </ParticleBurstContext.Provider>
  );
}

export function useParticleBurst() {
  return useContext(ParticleBurstContext);
}
