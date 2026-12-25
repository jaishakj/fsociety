import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { SantaCap, SnowflakeIcon } from "@/components/christmas/ChristmasAssets";
import { type MascotReactionMode } from "@/components/mascot/mascotPhysics";
import { isChristmasActive } from "@/config/christmasTheme";
import {
  createGlowSprite,
  preloadImageAsset,
  useMascotCanvas,
  type SharedMascotRig,
} from "@/components/mascot/useMascotCanvas";

// Reused Web Audio synthesizer — only invoked from direct user boop gestures
let sharedAudioCtx: AudioContext | null = null;

function playMascotSound(type: "pop" | "surprise" | "chime" | "dizzy") {
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtor();
    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume();
    }
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;

    if (type === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "surprise") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === "chime") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        gain.gain.setValueAtTime(0.09, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.28);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.15);
      osc.frequency.linearRampToValueAtTime(340, now + 0.3);
      osc.frequency.linearRampToValueAtTime(120, now + 0.45);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch {
    // AudioContext blocked or unsupported
  }
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: "heart" | "star" | "dizzy" | "sparkle";
  scale: number;
}

interface InteractiveHeroMascotProps {
  className?: string;
  title?: string;
}

const NATIVE_W = 736;
const NATIVE_H = 981;

export function InteractiveHeroMascot({
  className = "",
  title = "FSOCIETY Mascot",
}: InteractiveHeroMascotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [reaction, setReaction] = useState<MascotReactionMode>("normal");
  const [boopCount, setBoopCount] = useState(0);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isAssetReady, setIsAssetReady] = useState(false);

  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const particleIdRef = useRef(0);
  const lastClickTimeRef = useRef(0);
  const rapidClickCountRef = useRef(0);
  const reactionTimeoutRef = useRef<number | null>(null);

  // Pre-rendered glow/shadow sprites (avoids per-frame shadowBlur costs)
  const sprites = useMemo(() => {
    if (typeof document === "undefined") return null;
    return {
      shadow: createGlowSprite({
        radius: 130,
        stops: [
          [0, "rgba(0, 0, 0, 0.56)"],
          [0.55, "rgba(0, 0, 0, 0.22)"],
          [1, "rgba(0, 0, 0, 0)"],
        ],
      }),
      heartGlow: createGlowSprite({
        radius: 64,
        stops: [
          [0, "rgba(255, 245, 70, 0.85)"],
          [0.45, "rgba(255, 215, 0, 0.34)"],
          [1, "rgba(255, 200, 0, 0)"],
        ],
      }),
      starGlow: createGlowSprite({
        radius: 42,
        stops: [
          [0, "rgba(255, 240, 80, 0.72)"],
          [0.6, "rgba(255, 215, 0, 0.2)"],
          [1, "rgba(255, 215, 0, 0)"],
        ],
      }),
      rimLight: createGlowSprite({
        radius: 260,
        stops: [
          [0, "rgba(255, 85, 110, 0.28)"],
          [0.55, "rgba(255, 46, 67, 0.08)"],
          [1, "rgba(255, 46, 67, 0)"],
        ],
      }),
    };
  }, []);

  useEffect(() => {
    let active = true;
    void preloadImageAsset("/mascot-base.png", "/hero-model.png").then((img) => {
      if (!active || !img) return;
      baseImgRef.current = img;
      setIsAssetReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const drawExpression = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      mode: MascotReactionMode,
      alpha: number,
      rig: SharedMascotRig,
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha *= alpha;

      const eyeW = 46;
      const eyeH = 94;

      if (mode === "dizzy") {
        ctx.rotate(rig.time * 8);
        ctx.fillStyle = "#0b0b0e";
        ctx.font = "bold 44px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("@", 0, 0);
      } else if (mode === "happy") {
        ctx.strokeStyle = "#0b0b0e";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 10, 22, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 60, 90, 0.30)";
        ctx.beginPath();
        ctx.ellipse(cx < NATIVE_W * 0.5 ? -18 : 18, 48, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === "starstruck") {
        if (sprites) {
          ctx.drawImage(sprites.starGlow, -42, -42, 84, 84);
        }
        ctx.rotate(rig.time * 4);
        ctx.fillStyle = "#ffea00";
        ctx.beginPath();
        const spikes = 4;
        const outerR = 26;
        const innerR = 9;
        for (let sp = 0; sp < spikes * 2; sp++) {
          const r = sp % 2 === 0 ? outerR : innerR;
          const angle = (sp * Math.PI) / spikes;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          if (sp === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        const blinkClosed = rig.blink.closedAmount;
        const blinkScaleY = Math.max(0.08, 1 - blinkClosed * 0.92);
        const surprisedScale = mode === "surprised" ? 1.24 : 1;
        ctx.scale(surprisedScale, blinkScaleY * (mode === "surprised" ? 1.16 : 1));

        ctx.fillStyle = "#0b0b0e";
        ctx.beginPath();
        ctx.roundRect(-eyeW * 0.5, -eyeH * 0.5, eyeW, eyeH, eyeW * 0.5);
        ctx.fill();

        const highlightAlpha = Math.max(0, 1 - blinkClosed * 1.4);
        if (highlightAlpha > 0.04) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * highlightAlpha})`;
          ctx.beginPath();
          ctx.ellipse(eyeW * 0.16, -eyeH * 0.24, 7.5, 13, Math.PI * 0.08, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 255, 255, ${0.26 * highlightAlpha})`;
          ctx.beginPath();
          ctx.ellipse(-eyeW * 0.18, eyeH * 0.22, 4.5, 7.5, -Math.PI * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    },
    [sprites],
  );

  const onRenderFrame = useCallback(
    (ctx: CanvasRenderingContext2D, rig: SharedMascotRig, breath: number, floatY: number) => {
      const baseImg = baseImgRef.current;
      if (!baseImg) return;

      // 1. Reactive grounded contact shadow (shrinks/fades slightly as mascot rises)
      const liftRatio = Math.max(-1, Math.min(1, (-floatY + (rig.squashY.value - 1) * 35) / 14));
      if (sprites) {
        const shadowScaleX = 1.05 - liftRatio * 0.14 + (rig.squashX.value - 1) * 0.45;
        const shadowW = 360 * shadowScaleX;
        const shadowH = 44 * (1 - liftRatio * 0.12);
        const shadowX = NATIVE_W * 0.5 + rig.bodyShiftX.value * 0.4 - shadowW * 0.5;
        const shadowY = 926 - shadowH * 0.5;
        ctx.save();
        ctx.globalAlpha = Math.max(0.28, Math.min(0.95, 0.72 - liftRatio * 0.22));
        ctx.drawImage(sprites.shadow, shadowX, shadowY, shadowW, shadowH);
        ctx.restore();
      }

      // 2. Subtle pointer-driven rim glow behind torso/head for 3D depth
      if (sprites) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.5 + breath * 0.12;
        const rimX = NATIVE_W * 0.5 + rig.eyeX.value * 4.5;
        const rimY = 470 + floatY + rig.eyeY.value * 3.5;
        ctx.drawImage(sprites.rimLight, rimX - 240, rimY - 240, 480, 480);
        ctx.restore();
      }

      // 3. Whole-body rig anchored at feet (368, 900)
      const originX = NATIVE_W * 0.5;
      const originY = 900;
      const breathScaleY = breath * 0.022;
      const breathScaleX = -breath * 0.011;
      const totalScaleX = rig.squashX.value + breathScaleX;
      const totalScaleY = rig.squashY.value + breathScaleY;
      const dizzyWobble =
        rig.reaction === "dizzy" ? Math.sin(rig.time * 12) * 0.13 : 0;

      ctx.save();
      ctx.translate(originX + rig.bodyShiftX.value * 0.35, originY + floatY);
      ctx.rotate(rig.bodyLean.value + dizzyWobble);
      ctx.scale(totalScaleX, totalScaleY);
      ctx.translate(-originX, -originY);

      // A. Body below neck notch (y >= 610)
      ctx.drawImage(baseImg, 0, 610, NATIVE_W, NATIVE_H - 610, 0, 610, NATIVE_W, NATIVE_H - 610);

      // Heart neon pulse synced softly with breathing
      const heartX = 430.5;
      const heartY = 668.5;
      const boost = rig.reaction === "happy" || rig.reaction === "starstruck" ? 1.38 : 1;
      const heartR = (38 + breath * 9) * boost;
      if (sprites) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = Math.min(1, (0.72 + breath * 0.24) * (boost > 1 ? 1.15 : 1));
        ctx.drawImage(sprites.heartGlow, heartX - heartR, heartY - heartR, heartR * 2, heartR * 2);
        ctx.restore();
      }

      // B. Head layer (y 320..616) pivoting smoothly around neck (368, 612)
      ctx.save();
      ctx.translate(originX + rig.headX.value * 0.6, 612 + rig.headY.value * 0.45);
      ctx.rotate(rig.headTilt.value);
      ctx.translate(-originX, -612);

      ctx.drawImage(baseImg, 0, 320, NATIVE_W, 296, 0, 320, NATIVE_W, 296);

      // C. Continuous ear slice deformation inside head space (with follow-through lag)
      const earBaseY = 320;
      const earTopY = 70;
      const earHeight = earBaseY - earTopY;
      const numSlices = 48;
      const sliceH = earHeight / numSlices;
      for (let i = 0; i < numSlices; i++) {
        const sy = earTopY + i * sliceH;
        const t = Math.max(0, Math.min(1, (earBaseY - sy) / earHeight));
        const bendFactor = Math.pow(t, 1.55);

        const leftOffset = rig.appendageLeft.value * bendFactor;
        ctx.drawImage(baseImg, 150, sy, 215, sliceH + 0.5, 150 + leftOffset, sy, 215, sliceH + 0.5);

        const rightOffset = rig.appendageRight.value * bendFactor;
        ctx.drawImage(baseImg, 375, sy, 205, sliceH + 0.5, 375 + rightOffset, sy, 205, sliceH + 0.5);
      }

      // D. Blended eye expressions + gaze + eased blink
      const leftEyeX = 276.5 + rig.eyeX.value;
      const leftEyeY = 489.5 + rig.eyeY.value;
      const rightEyeX = 451.0 + rig.eyeX.value;
      const rightEyeY = 488.0 + rig.eyeY.value;

      if (rig.reactionBlend < 1 && rig.prevReaction !== rig.reaction) {
        drawExpression(ctx, leftEyeX, leftEyeY, rig.prevReaction, 1 - rig.reactionBlend, rig);
        drawExpression(ctx, rightEyeX, rightEyeY, rig.prevReaction, 1 - rig.reactionBlend, rig);
        drawExpression(ctx, leftEyeX, leftEyeY, rig.reaction, rig.reactionBlend, rig);
        drawExpression(ctx, rightEyeX, rightEyeY, rig.reaction, rig.reactionBlend, rig);
      } else {
        drawExpression(ctx, leftEyeX, leftEyeY, rig.reaction, 1, rig);
        drawExpression(ctx, rightEyeX, rightEyeY, rig.reaction, 1, rig);
      }

      ctx.restore();
      ctx.restore();
    },
    [drawExpression, sprites],
  );

  const { triggerBoopImpulse } = useMascotCanvas(
    containerRef,
    canvasRef,
    NATIVE_W,
    NATIVE_H,
    reaction,
    isAssetReady,
    {
      faceCenterRatioX: 0.49,
      faceCenterRatioY: 0.49,
      maxGazeX: 14,
      maxGazeY: 10,
      maxAppendageImpulse: 28,
      onRenderFrame,
    },
  );

  const spawnParticles = useCallback((type: Particle["type"], count = 6) => {
    const next: Particle[] = [];
    for (let i = 0; i < count; i++) {
      next.push({
        id: ++particleIdRef.current,
        x: 48 + (Math.random() - 0.5) * 32,
        y: 58 + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 55,
        vy: -Math.random() * 85 - 45,
        type,
        scale: Math.random() * 0.4 + 0.85,
      });
    }
    setParticles((prev) => [...prev.slice(-16), ...next]);
  }, []);

  const handleBoop = () => {
    const now = Date.now();
    const timeSinceLast = now - lastClickTimeRef.current;
    lastClickTimeRef.current = now;

    if (timeSinceLast < 1400) {
      rapidClickCountRef.current += 1;
    } else {
      rapidClickCountRef.current = 1;
    }

    if (reactionTimeoutRef.current) {
      window.clearTimeout(reactionTimeoutRef.current);
    }

    setBoopCount((prev) => prev + 1);

    if (rapidClickCountRef.current >= 4) {
      setReaction("dizzy");
      setSpeechBubble("WHOA DIZZY!! @@");
      playMascotSound("dizzy");
      spawnParticles("dizzy", 6);
      rapidClickCountRef.current = 0;
      triggerBoopImpulse(true);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 2000);
      return;
    }

    triggerBoopImpulse(false);
    const cycle = (boopCount % 3) + 1;

    if (cycle === 1) {
      setReaction("happy");
      setSpeechBubble("<3");
      playMascotSound("pop");
      spawnParticles("heart", 7);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1200);
    } else if (cycle === 2) {
      setReaction("surprised");
      setSpeechBubble("!");
      playMascotSound("surprise");

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1100);
    } else {
      setReaction("starstruck");
      setSpeechBubble("*_*");
      playMascotSound("chime");
      spawnParticles("star", 8);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1300);
    }
  };

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={`Interact with ${title} mascot`}
      className={`group relative aspect-[3/4] w-full max-w-[22rem] sm:max-w-sm flex items-end justify-center select-none cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] rounded-3xl ${className}`}
      onClick={handleBoop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleBoop();
        }
      }}
      title="Click or tap to interact with the FSOCIETY Mascot!"
    >
      {/* Reserved silhouette placeholder prevents abrupt pop-in before base image decodes */}
      {!isAssetReady ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-8 bottom-4 top-12 animate-pulse rounded-full bg-white/[0.04]"
        />
      ) : null}

      <div className="pointer-events-none absolute -top-8 z-30 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/70 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--color-signal)] backdrop-blur transition-transform duration-300 group-hover:scale-105">
        <span className="inline-block h-1.5 w-1.5 animate-ping rounded-full bg-[var(--color-signal)]" />
        <span>{boopCount === 0 ? "Click to Boop" : `Booped ${boopCount}x`}</span>
      </div>

      <AnimatePresence>
        {speechBubble ? (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: -20, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="pointer-events-none absolute -top-6 right-8 z-40 rounded-2xl border border-[var(--color-signal)]/40 bg-[var(--color-panel)] px-3 py-1 font-mono text-xs font-bold text-yellow-300 shadow-[0_0_20px_rgba(255,46,67,0.3)]"
          >
            {speechBubble}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 1, x: `${p.x}%`, y: `${p.y}%`, scale: p.scale }}
            animate={{
              opacity: 0,
              x: `${p.x + p.vx * 0.4}%`,
              y: `${p.y + p.vy * 0.4}%`,
              scale: p.scale * 1.35,
            }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            className="absolute text-sm font-bold"
          >
            {isChristmasActive() && p.type !== "dizzy" ? (
              <span className="inline-flex text-[#FFF8EC] drop-shadow-[0_0_8px_rgba(255,248,236,0.9)]">
                <SnowflakeIcon size={p.type === "heart" ? 16 : 13} />
              </span>
            ) : p.type === "heart" ? (
              <span className="text-[#ffe600] drop-shadow-[0_0_8px_#ffe600]">♥</span>
            ) : p.type === "star" ? (
              <span className="text-yellow-300 drop-shadow-[0_0_10px_gold]">★</span>
            ) : p.type === "dizzy" ? (
              <span className="text-[var(--color-signal)] font-mono">@</span>
            ) : (
              <span className="text-white drop-shadow-[0_0_6px_white]">✦</span>
            )}
          </motion.div>
        ))}
      </div>

      {/* Tailored Santa cap seated on flat head top between ears, drooping left so HOPE ear & both eyes stay 100% clear */}
      {isChristmasActive() && isAssetReady ? (
        <motion.div
          key={`xmas-cap-${boopCount}`}
          aria-hidden="true"
          initial={false}
          animate={
            boopCount > 0
              ? { y: [0, 3, -2, 0], rotate: [-14, -19, -10, -14] }
              : { y: 0, rotate: -14 }
          }
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="pointer-events-none absolute left-[46%] top-[23%] z-20 w-[40%] origin-bottom -translate-x-1/2"
        >
          <SantaCap fluid droopLeft />
        </motion.div>
      ) : null}

      <canvas
        ref={canvasRef}
        role="img"
        aria-label={title}
        className={`h-full w-full object-contain object-bottom transition-opacity duration-200 group-hover:scale-[1.01] ${isAssetReady ? "opacity-100" : "opacity-0"}`}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
