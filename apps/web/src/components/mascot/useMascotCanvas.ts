import { useCallback, useEffect, useRef, type RefObject } from "react";

import {
  clampDt,
  createBlinkState,
  createSaccadeState,
  sampleAsymmetricBreath,
  stepBlinkState,
  stepCriticalSpring,
  stepDampedSpring,
  stepSaccadeState,
  type MascotReactionMode,
  type SpringState,
} from "@/components/mascot/mascotPhysics";

export interface GlowSpriteSpec {
  radius: number;
  stops: Array<[number, string]>;
}

export function createGlowSprite({ radius, stops }: GlowSpriteSpec): HTMLCanvasElement {
  const size = Math.ceil(radius * 2);
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  if (octx) {
    const grad = octx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    octx.fillStyle = grad;
    octx.fillRect(0, 0, size, size);
  }
  return off;
}

export function preloadImageAsset(
  src: string,
  fallbackSrc?: string,
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => undefined).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!fallbackSrc) {
        resolve(null);
        return;
      }
      const fb = new Image();
      fb.src = fallbackSrc;
      fb.onload = () => resolve(fb);
      fb.onerror = () => resolve(null);
    };
  });
}

export interface SharedMascotRig {
  time: number;
  lastPointerAt: number;
  pointerActive: boolean;
  targetGazeX: number;
  targetGazeY: number;
  eyeX: SpringState;
  eyeY: SpringState;
  headX: SpringState;
  headY: SpringState;
  headTilt: SpringState;
  bodyLean: SpringState;
  bodyShiftX: SpringState;
  appendageLeft: SpringState;
  appendageRight: SpringState;
  squashX: SpringState;
  squashY: SpringState;
  anticipationTimer: number;
  lastMouseX: number;
  blink: ReturnType<typeof createBlinkState>;
  saccade: ReturnType<typeof createSaccadeState>;
  reaction: MascotReactionMode;
  prevReaction: MascotReactionMode;
  reactionBlend: number;
  isReducedMotion: boolean;
  isVisible: boolean;
  isTabActive: boolean;
}

export interface MascotCanvasConfig {
  faceCenterRatioX: number;
  faceCenterRatioY: number;
  maxGazeX: number;
  maxGazeY: number;
  maxAppendageImpulse: number;
  onRenderFrame: (
    ctx: CanvasRenderingContext2D,
    rig: SharedMascotRig,
    breath: number,
    floatY: number,
    dt: number,
  ) => void;
}

export function useMascotCanvas(
  containerRef: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  nativeW: number,
  nativeH: number,
  reaction: MascotReactionMode,
  isAssetReady: boolean,
  config: MascotCanvasConfig,
) {
  const rigRef = useRef<SharedMascotRig>({
    time: 0,
    lastPointerAt: -10,
    pointerActive: false,
    targetGazeX: 0,
    targetGazeY: 0,
    eyeX: { value: 0, velocity: 0 },
    eyeY: { value: 0, velocity: 0 },
    headX: { value: 0, velocity: 0 },
    headY: { value: 0, velocity: 0 },
    headTilt: { value: 0, velocity: 0 },
    bodyLean: { value: 0, velocity: 0 },
    bodyShiftX: { value: 0, velocity: 0 },
    appendageLeft: { value: 0, velocity: 0 },
    appendageRight: { value: 0, velocity: 0 },
    squashX: { value: 1, velocity: 0 },
    squashY: { value: 1, velocity: 0 },
    anticipationTimer: 0,
    lastMouseX: 0,
    blink: createBlinkState(),
    saccade: createSaccadeState(),
    reaction: "normal",
    prevReaction: "normal",
    reactionBlend: 1,
    isReducedMotion: false,
    isVisible: true,
    isTabActive: typeof document === "undefined" ? true : document.visibilityState !== "hidden",
  });

  const configRef = useRef(config);
  configRef.current = config;

  // Keep latest render frame helper accessible for reduced-motion & pause/resume draws
  const drawOnce = useCallback(
    (dt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(nativeW * dpr);
      const targetH = Math.round(nativeH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const rig = rigRef.current;
      const breath = rig.isReducedMotion ? 0 : sampleAsymmetricBreath(rig.time);
      const floatY = rig.isReducedMotion
        ? 0
        : -6.5 * breath + Math.sin(rig.time * 1.15) * 2.2;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, nativeW, nativeH);
      configRef.current.onRenderFrame(ctx, rig, breath, floatY, dt);
      ctx.restore();
    },
    [canvasRef, nativeH, nativeW],
  );

  // Sync reaction changes with smooth 160ms crossfade
  useEffect(() => {
    const rig = rigRef.current;
    if (rig.reaction !== reaction) {
      rig.prevReaction = rig.reaction;
      rig.reaction = reaction;
      rig.reactionBlend = 0;
      if (rig.isReducedMotion) {
        rig.reactionBlend = 1;
        drawOnce(0);
      }
    }
  }, [drawOnce, reaction]);

  // Pointer & Touch gaze tracking
  useEffect(() => {
    const setGazeFromClient = (clientX: number, clientY: number, applyImpulse: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const cfg = configRef.current;
      const faceCenterX = rect.left + rect.width * cfg.faceCenterRatioX;
      const faceCenterY = rect.top + rect.height * cfg.faceCenterRatioY;
      const dx = clientX - faceCenterX;
      const dy = clientY - faceCenterY;
      const dist = Math.hypot(dx, dy) || 1;

      const rig = rigRef.current;
      rig.targetGazeX = (dx / dist) * Math.min(cfg.maxGazeX, Math.abs(dx) / 14);
      rig.targetGazeY = (dy / dist) * Math.min(cfg.maxGazeY, Math.abs(dy) / 14);
      rig.pointerActive = true;
      rig.lastPointerAt = rig.time;

      if (applyImpulse && rig.lastMouseX !== 0) {
        const vx = clientX - rig.lastMouseX;
        if (Math.abs(vx) > 3) {
          const impulse = Math.max(
            -cfg.maxAppendageImpulse,
            Math.min(cfg.maxAppendageImpulse, -vx * 2.6),
          );
          rig.appendageLeft.velocity += impulse;
          rig.appendageRight.velocity += impulse * 0.88;
        }
      }
      rig.lastMouseX = clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      setGazeFromClient(e.clientX, e.clientY, e.pointerType !== "touch");
    };

    const onPointerDown = (e: PointerEvent) => {
      setGazeFromClient(e.clientX, e.clientY, false);
    };

    const onPointerLeaveWindow = () => {
      const rig = rigRef.current;
      rig.pointerActive = false;
      rig.targetGazeX = 0;
      rig.targetGazeY = 0;
      rig.lastMouseX = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("mouseleave", onPointerLeaveWindow, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("mouseleave", onPointerLeaveWindow);
    };
  }, [canvasRef]);

  // Trigger subtle boop anticipation -> stretch -> settle sequence
  const triggerBoopImpulse = useCallback((isDizzy = false) => {
    const rig = rigRef.current;
    if (rig.isReducedMotion) return;

    if (isDizzy) {
      rig.squashY.value = 0.86;
      rig.squashX.value = 1.12;
      rig.squashY.velocity = 1.6;
      rig.appendageLeft.velocity += 240;
      rig.appendageRight.velocity -= 240;
      rig.headTilt.velocity += 2.6;
      return;
    }

    // Tiny anticipation squash before spring rebounds into stretch & ear follow-through
    rig.anticipationTimer = 0.065;
    rig.squashY.value = 0.86;
    rig.squashX.value = 1.13;
    rig.squashY.velocity = -0.9;
    rig.squashX.velocity = 0.7;
    const dir = Math.random() > 0.5 ? 1 : -1;
    rig.appendageLeft.velocity += dir * 165;
    rig.appendageRight.velocity += dir * 145;
    rig.bodyLean.velocity += dir * 0.65;
  }, []);

  // Main delta-time RAF loop with IntersectionObserver, visibilitychange, and reduced motion
  useEffect(() => {
    const rig = rigRef.current;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    rig.isReducedMotion = mql.matches;

    let animId: number | null = null;
    let lastTimestamp = performance.now();
    let nextTwitchAt = 2.6 + Math.random() * 2.8;

    const stopLoop = () => {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    const tick = (now: number) => {
      animId = null;
      if (!rig.isVisible || !rig.isTabActive || rig.isReducedMotion) {
        return;
      }

      const dt = clampDt(now - lastTimestamp);
      lastTimestamp = now;

      if (dt > 0) {
        rig.time += dt;

        // Anticipation phase completes into energetic stretch rebound
        if (rig.anticipationTimer > 0) {
          rig.anticipationTimer -= dt;
          if (rig.anticipationTimer <= 0) {
            rig.anticipationTimer = 0;
            rig.squashY.velocity += 3.8;
            rig.squashX.velocity -= 2.6;
          }
        }

        // Crossfade expressions over ~160ms
        if (rig.reactionBlend < 1) {
          rig.reactionBlend = Math.min(1, rig.reactionBlend + dt / 0.16);
        }

        // Idle saccades & return-to-center when pointer stops/leaves
        const pointerIdleAge = rig.time - rig.lastPointerAt;
        const cfg = configRef.current;
        let desiredGazeX = rig.targetGazeX;
        let desiredGazeY = rig.targetGazeY;
        if (!rig.pointerActive || pointerIdleAge > 1.8) {
          const sac = stepSaccadeState(
            rig.saccade,
            dt,
            cfg.maxGazeX * 0.75,
            cfg.maxGazeY * 0.75,
          );
          desiredGazeX = sac.x;
          desiredGazeY = sac.y;
        }

        // Occasional idle ear/hair micro-twitches
        if (rig.time >= nextTwitchAt) {
          nextTwitchAt = rig.time + 2.6 + Math.random() * 3.0;
          if (rig.reaction === "normal") {
            const kick = (Math.random() > 0.5 ? 1 : -1) * (85 + Math.random() * 75);
            if (Math.random() > 0.45) {
              rig.appendageLeft.velocity += kick;
            } else {
              rig.appendageRight.velocity += kick;
            }
          }
        }

        // Layered spring stiffness (eyes fastest -> head medium -> body slowest)
        stepCriticalSpring(rig.eyeX, desiredGazeX, 22, dt);
        stepCriticalSpring(rig.eyeY, desiredGazeY, 22, dt);

        stepCriticalSpring(rig.headX, desiredGazeX * 0.42, 10.5, dt);
        stepCriticalSpring(rig.headY, desiredGazeY * 0.34, 10.5, dt);
        stepCriticalSpring(
          rig.headTilt,
          Math.max(-0.045, Math.min(0.045, desiredGazeX * 0.0032)),
          10.5,
          dt,
        );

        stepCriticalSpring(
          rig.bodyLean,
          Math.max(-0.025, Math.min(0.025, desiredGazeX * 0.0018)),
          6.2,
          dt,
        );
        stepCriticalSpring(rig.bodyShiftX, desiredGazeX * 0.35, 6.2, dt);

        // Ears/hair follow behind with subtle ambient sway + spring lag
        const swayTarget = Math.sin(rig.time * 1.45) * 1.4 - rig.headTilt.velocity * 14;
        stepDampedSpring(rig.appendageLeft, swayTarget, 9.5, 0.42, dt);
        stepDampedSpring(rig.appendageRight, swayTarget * 0.92, 9.2, 0.44, dt);

        // Squash & stretch recovery
        stepDampedSpring(rig.squashX, 1, 16, 0.52, dt);
        stepDampedSpring(rig.squashY, 1, 16, 0.52, dt);

        // Irregular eased blink
        stepBlinkState(rig.blink, dt);
      }

      drawOnce(dt);
      animId = requestAnimationFrame(tick);
    };

    const startOrStop = () => {
      if (rig.isVisible && rig.isTabActive && !rig.isReducedMotion) {
        if (animId === null) {
          lastTimestamp = performance.now();
          animId = requestAnimationFrame(tick);
        }
      } else {
        stopLoop();
        drawOnce(0);
      }
    };

    const onReducedMotionChange = (event: MediaQueryListEvent) => {
      rig.isReducedMotion = event.matches;
      startOrStop();
    };

    const onVisibilityChange = () => {
      rig.isTabActive = document.visibilityState !== "hidden";
      startOrStop();
    };

    const observer =
      typeof IntersectionObserver !== "undefined" && containerRef.current
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              rig.isVisible = entry.isIntersecting;
              startOrStop();
            },
            { threshold: 0.02 },
          )
        : null;

    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    mql.addEventListener("change", onReducedMotionChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    startOrStop();

    return () => {
      stopLoop();
      observer?.disconnect();
      mql.removeEventListener("change", onReducedMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [containerRef, drawOnce, isAssetReady]);

  return { rigRef, triggerBoopImpulse, drawOnce };
}
