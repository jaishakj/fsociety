import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
}

/**
 * Lightweight, GPU-friendly ambient snowfall canvas.
 * - Behind content (z-0), above background gradient.
 * - ~90 flakes on desktop, ~40 on mobile; DPR capped at 1.5.
 * - Pauses automatically on hidden tab.
 * - Disabled entirely under prefers-reduced-motion.
 */
export function SnowfallCanvas({ className = "fixed inset-0 z-0 pointer-events-none" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    let rafId: number | null = null;
    let lastTs = 0;
    let hidden = document.hidden;

    const seedFlakes = (w: number, h: number) => {
      const count = w < 640 ? 40 : 90;
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.2,
        speedY: 16 + Math.random() * 26,
        driftAmp: 10 + Math.random() * 18,
        driftFreq: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.18 + Math.random() * 0.42,
      }));
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (flakes.length === 0) seedFlakes(width, height);
    };

    resize();

    const tick = (now: number) => {
      if (hidden) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - (lastTs || now)) / 1000));
      lastTs = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#FFF8EC";

      for (const f of flakes) {
        f.y += f.speedY * dt;
        const x = f.x + Math.sin(t * f.driftFreq + f.phase) * f.driftAmp;
        if (f.y - f.r > height) {
          f.y = -f.r * 2;
          f.x = Math.random() * width;
        }
        ctx.globalAlpha = f.opacity;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      hidden = document.hidden;
      if (hidden && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!hidden && rafId === null) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
