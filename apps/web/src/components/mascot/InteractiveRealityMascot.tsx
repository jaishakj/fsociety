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

let sharedRealityAudioCtx: AudioContext | null = null;

function playRealitySound(type: "pop" | "surprise" | "chime" | "dizzy") {
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!sharedRealityAudioCtx) sharedRealityAudioCtx = new AudioCtor();
    if (sharedRealityAudioCtx.state === "suspended") {
      void sharedRealityAudioCtx.resume();
    }
    const ctx = sharedRealityAudioCtx;
    const now = ctx.currentTime;

    if (type === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.08);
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
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(960, now + 0.14);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === "chime") {
      [587.33, 739.99, 880.0, 1174.66].forEach((freq, i) => {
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
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.15);
      osc.frequency.linearRampToValueAtTime(360, now + 0.3);
      osc.frequency.linearRampToValueAtTime(130, now + 0.45);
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

interface InteractiveRealityMascotProps {
  className?: string;
  title?: string;
}

const NATIVE_W = 592;
const NATIVE_H = 1024;

export function InteractiveRealityMascot({
  className = "",
  title = "Reality Mascot",
}: InteractiveRealityMascotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [reaction, setReaction] = useState<MascotReactionMode>("normal");
  const [boopCount, setBoopCount] = useState(0);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isAssetReady, setIsAssetReady] = useState(false);

  const baseImgRef = useRef<HTMLImageElement | null>(null);
  const gearImgRef = useRef<HTMLImageElement | null>(null);
  const gearPhysicsRef = useRef({ rotation: 0, spinVel: 0 });
  const particleIdRef = useRef(0);
  const lastClickTimeRef = useRef(0);
  const rapidClickCountRef = useRef(0);
  const reactionTimeoutRef = useRef<number | null>(null);

  // Pre-rendered glow/shadow sprites (avoids per-frame shadowBlur on Android GPUs)
  const sprites = useMemo(() => {
    if (typeof document === "undefined") return null;
    return {
      shadow: createGlowSprite({
        radius: 120,
        stops: [
          [0, "rgba(0, 0, 0, 0.58)"],
          [0.55, "rgba(0, 0, 0, 0.24)"],
          [1, "rgba(0, 0, 0, 0)"],
        ],
      }),
      gearShadow: createGlowSprite({
        radius: 82,
        stops: [
          [0, "rgba(0, 0, 0, 0.55)"],
          [0.65, "rgba(0, 0, 0, 0.18)"],
          [1, "rgba(0, 0, 0, 0)"],
        ],
      }),
      gearBloom: createGlowSprite({
        radius: 96,
        stops: [
          [0, "rgba(255, 90, 160, 0.72)"],
          [0.55, "rgba(255, 90, 160, 0.25)"],
          [1, "rgba(255, 90, 160, 0)"],
        ],
      }),
      pinkGlow: createGlowSprite({
        radius: 36,
        stops: [
          [0, "rgba(255, 95, 165, 0.65)"],
          [0.55, "rgba(255, 64, 129, 0.2)"],
          [1, "rgba(255, 64, 129, 0)"],
        ],
      }),
      rimLight: createGlowSprite({
        radius: 240,
        stops: [
          [0, "rgba(255, 95, 165, 0.24)"],
          [0.55, "rgba(190, 80, 255, 0.08)"],
          [1, "rgba(190, 80, 255, 0)"],
        ],
      }),
    };
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      preloadImageAsset("/reality-mascot-base.png", "/reality-hero.jpg"),
      preloadImageAsset("/reality-gear.png"),
    ]).then(([baseImg, gearImg]) => {
      if (!active) return;
      baseImgRef.current = baseImg;
      gearImgRef.current = gearImg;
      setIsAssetReady(Boolean(baseImg));
    });
    return () => {
      active = false;
    };
  }, []);

  const drawExpressionLayer = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      isRight: boolean,
      mode: MascotReactionMode,
      alpha: number,
      rig: SharedMascotRig,
      gazeX: number,
      gazeY: number,
    ) => {
      if (alpha <= 0.01) return;
      const socketW = 46;
      const socketH = 44;
      const pupilW = 26;
      const pupilH = 34;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha *= alpha;

      // Clip inside cyber eye socket frame
      ctx.beginPath();
      ctx.roundRect(-socketW * 0.5, -socketH * 0.5, socketW, socketH, [13, 13, 20, 20]);
      ctx.clip();

      const bgGrad = ctx.createLinearGradient(0, -socketH * 0.5, 0, socketH * 0.5);
      bgGrad.addColorStop(0, "rgba(8, 7, 12, 0.45)");
      bgGrad.addColorStop(1, "rgba(25, 20, 28, 0.05)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-socketW * 0.5, -socketH * 0.5, socketW, socketH);

      if (mode === "dizzy") {
        if (sprites) ctx.drawImage(sprites.pinkGlow, -24, -24, 48, 48);
        ctx.save();
        ctx.rotate(rig.time * 8);
        ctx.strokeStyle = "#ff4081";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 4; a += 0.18) {
          const r = 2.0 + a * 2.8;
          const x = Math.cos(a) * r;
          const y = Math.sin(a) * r;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      } else if (mode === "happy") {
        if (sprites) ctx.drawImage(sprites.pinkGlow, -24, -24, 48, 48);
        ctx.strokeStyle = "#ff77a8";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 4, 15, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 75, 140, 0.35)";
        ctx.beginPath();
        ctx.ellipse(isRight ? 18 : -18, 24, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === "starstruck") {
        if (sprites) ctx.drawImage(sprites.pinkGlow, -26, -26, 52, 52);
        ctx.save();
        ctx.rotate(rig.time * 4);
        ctx.fillStyle = "#ffea00";
        ctx.beginPath();
        const spikes = 4;
        const outerR = 21;
        const innerR = 7;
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
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(gazeX, gazeY);
        const pupilScale = mode === "surprised" ? 1.18 : 1.0;
        ctx.scale(pupilScale, pupilScale);

        const pupilGrad = ctx.createLinearGradient(0, -pupilH * 0.5, 0, pupilH * 0.5);
        pupilGrad.addColorStop(0, "#0c0a10");
        pupilGrad.addColorStop(0.5, "#15101a");
        pupilGrad.addColorStop(1, "#230e1d");
        ctx.fillStyle = pupilGrad;
        ctx.beginPath();
        ctx.roundRect(-pupilW * 0.5, -pupilH * 0.5, pupilW, pupilH, pupilW * 0.5);
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 95, 160, 0.75)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(
          -pupilW * 0.5 + 1.2,
          -pupilH * 0.5 + 1.2,
          pupilW - 2.4,
          pupilH - 2.4,
          (pupilW - 2.4) * 0.5,
        );
        ctx.stroke();

        ctx.fillStyle = "#040306";
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.beginPath();
        ctx.ellipse(pupilW * 0.22, -pupilH * 0.22, 3.8, 6.2, Math.PI * 0.12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 140, 190, 0.45)";
        ctx.beginPath();
        ctx.ellipse(-pupilW * 0.22, pupilH * 0.22, 2.2, 4.0, -Math.PI * 0.12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(-pupilW * 0.15, -pupilH * 0.32, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Smooth eased eyelid curve dropping down over pupil
        const blinkClosed = rig.blink.closedAmount;
        if (blinkClosed > 0.02) {
          const lidHeight = blinkClosed * socketH * 0.92;
          const lidBottomY = -socketH * 0.5 + lidHeight;
          ctx.fillStyle = "#18141e";
          ctx.fillRect(-socketW * 0.5 - 2, -socketH * 0.5 - 2, socketW + 4, lidHeight + 2);

          ctx.strokeStyle = `rgba(255, 120, 170, ${0.4 + 0.45 * blinkClosed})`;
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-socketW * 0.4, lidBottomY);
          ctx.quadraticCurveTo(0, lidBottomY + 3.5 * blinkClosed, socketW * 0.4, lidBottomY);
          ctx.stroke();
        }
      }

      ctx.restore();
    },
    [sprites],
  );

  const onRenderFrame = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      rig: SharedMascotRig,
      breath: number,
      floatY: number,
      dt: number,
    ) => {
      const baseImg = baseImgRef.current;
      if (!baseImg) return;

      // Delta-time gear spin decay + continuous ambient turn
      if (!rig.isReducedMotion && dt > 0) {
        const gp = gearPhysicsRef.current;
        gp.spinVel *= Math.exp(-3.6 * dt);
        gp.rotation += (gp.spinVel + 0.48) * dt;
      }

      // 1. Reactive grounded contact shadow
      const liftRatio = Math.max(-1, Math.min(1, (-floatY + (rig.squashY.value - 1) * 35) / 14));
      if (sprites) {
        const shadowScaleX = 1.05 - liftRatio * 0.14 + (rig.squashX.value - 1) * 0.45;
        const shadowW = 310 * shadowScaleX;
        const shadowH = 38 * (1 - liftRatio * 0.12);
        const shadowX = NATIVE_W * 0.5 + rig.bodyShiftX.value * 0.4 - shadowW * 0.5;
        const shadowY = 1004 - shadowH * 0.5;
        ctx.save();
        ctx.globalAlpha = Math.max(0.28, Math.min(0.95, 0.72 - liftRatio * 0.22));
        ctx.drawImage(sprites.shadow, shadowX, shadowY, shadowW, shadowH);
        ctx.restore();
      }

      // 2. Subtle pointer-driven rim light behind hoodie/hair
      if (sprites) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.48 + breath * 0.12;
        const rimX = NATIVE_W * 0.5 + rig.eyeX.value * 4.5;
        const rimY = 440 + floatY + rig.eyeY.value * 3.5;
        ctx.drawImage(sprites.rimLight, rimX - 210, rimY - 210, 420, 420);
        ctx.restore();
      }

      // 3. Whole-body rig anchored near sneakers (296, 990)
      const originX = NATIVE_W * 0.5;
      const originY = 990;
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

      // A. Body/Hoodie/Sneakers below collar notch (y >= 608)
      ctx.drawImage(baseImg, 0, 608, NATIVE_W, NATIVE_H - 608, 0, 608, NATIVE_W, NATIVE_H - 608);

      // Gear rotation + pre-rendered bloom / contact shadow (NO shadowBlur)
      const gearImg = gearImgRef.current;
      if (gearImg) {
        const gearX = 284.5;
        const gearY = 622.7;
        ctx.save();
        ctx.translate(gearX, gearY);
        if (sprites) {
          if (rig.reaction === "happy" || rig.reaction === "starstruck") {
            ctx.save();
            ctx.globalCompositeOperation = "screen";
            ctx.globalAlpha = 0.8 + breath * 0.2;
            ctx.drawImage(sprites.gearBloom, -96, -96, 192, 192);
            ctx.restore();
          } else {
            ctx.globalAlpha = 0.85;
            ctx.drawImage(sprites.gearShadow, -80, -76, 160, 160);
            ctx.globalAlpha = 1;
          }
        }
        ctx.rotate(gearPhysicsRef.current.rotation);
        ctx.drawImage(gearImg, -70, -70, 140, 140);
        ctx.restore();
      }

      // B. Head layer (y 260..614) pivoting smoothly at neck (288, 610)
      ctx.save();
      ctx.translate(288 + rig.headX.value * 0.6, 610 + rig.headY.value * 0.45);
      ctx.rotate(rig.headTilt.value);
      ctx.translate(-288, -610);

      ctx.drawImage(baseImg, 0, 260, NATIVE_W, 354, 0, 260, NATIVE_W, 354);

      // C. Continuous cloud-hair slice deformation (lagging behind head movement)
      const hairBaseY = 260;
      const hairTopY = 25;
      const hairHeight = hairBaseY - hairTopY;
      const numSlices = 48;
      const sliceH = hairHeight / numSlices;
      const hairLag = (rig.appendageLeft.value + rig.appendageRight.value) * 0.5;
      for (let i = 0; i < numSlices; i++) {
        const sy = hairTopY + i * sliceH;
        const t = Math.max(0, Math.min(1, (hairBaseY - sy) / hairHeight));
        const bendFactor = Math.pow(t, 1.5);
        const hairOffset = hairLag * bendFactor;
        ctx.drawImage(
          baseImg,
          0,
          sy,
          NATIVE_W,
          sliceH + 0.5,
          hairOffset,
          sy,
          NATIVE_W,
          sliceH + 0.5,
        );
      }

      // D. Blended cyber-vinyl gaze tracking & expressions
      const gazeX = Math.max(-9.0, Math.min(9.0, rig.eyeX.value));
      const gazeY = Math.max(-7.0, Math.min(7.0, rig.eyeY.value));

      const leftX = 220.0;
      const rightX = 358.0;
      const socketY = 447.0;

      if (rig.reactionBlend < 1 && rig.prevReaction !== rig.reaction) {
        drawExpressionLayer(
          ctx,
          leftX,
          socketY,
          false,
          rig.prevReaction,
          1 - rig.reactionBlend,
          rig,
          gazeX,
          gazeY,
        );
        drawExpressionLayer(
          ctx,
          rightX,
          socketY,
          true,
          rig.prevReaction,
          1 - rig.reactionBlend,
          rig,
          gazeX,
          gazeY,
        );
        drawExpressionLayer(
          ctx,
          leftX,
          socketY,
          false,
          rig.reaction,
          rig.reactionBlend,
          rig,
          gazeX,
          gazeY,
        );
        drawExpressionLayer(
          ctx,
          rightX,
          socketY,
          true,
          rig.reaction,
          rig.reactionBlend,
          rig,
          gazeX,
          gazeY,
        );
      } else {
        drawExpressionLayer(ctx, leftX, socketY, false, rig.reaction, 1, rig, gazeX, gazeY);
        drawExpressionLayer(ctx, rightX, socketY, true, rig.reaction, 1, rig, gazeX, gazeY);
      }

      ctx.restore();
      ctx.restore();
    },
    [drawExpressionLayer, sprites],
  );

  const { triggerBoopImpulse } = useMascotCanvas(
    containerRef,
    canvasRef,
    NATIVE_W,
    NATIVE_H,
    reaction,
    isAssetReady,
    {
      faceCenterRatioX: 0.48,
      faceCenterRatioY: 0.45,
      maxGazeX: 11,
      maxGazeY: 8,
      maxAppendageImpulse: 22,
      onRenderFrame,
    },
  );

  const spawnParticles = useCallback((type: Particle["type"], count = 6) => {
    const next: Particle[] = [];
    for (let i = 0; i < count; i++) {
      next.push({
        id: ++particleIdRef.current,
        x: 48 + (Math.random() - 0.5) * 32,
        y: 55 + (Math.random() - 0.5) * 16,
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
      setSpeechBubble("SYSTEM OVERHEAT @@");
      playRealitySound("dizzy");
      spawnParticles("dizzy", 6);
      rapidClickCountRef.current = 0;
      triggerBoopImpulse(true);
      gearPhysicsRef.current.spinVel += 12;

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 2000);
      return;
    }

    triggerBoopImpulse(false);
    gearPhysicsRef.current.spinVel += 6.5;
    const cycle = (boopCount % 3) + 1;

    if (cycle === 1) {
      setReaction("happy");
      setSpeechBubble("<3");
      playRealitySound("pop");
      spawnParticles("heart", 7);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1200);
    } else if (cycle === 2) {
      setReaction("surprised");
      setSpeechBubble("!");
      playRealitySound("surprise");

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1100);
    } else {
      setReaction("starstruck");
      setSpeechBubble("*_*");
      playRealitySound("chime");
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
      className={`group relative aspect-[9/16] w-full max-w-[14rem] sm:max-w-[15rem] lg:max-w-full flex items-end justify-center select-none cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-signal)] rounded-3xl ${className}`}
      onClick={handleBoop}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleBoop();
        }
      }}
      title="Click or tap to interact with the Reality Mascot!"
    >
      {/* Reserved silhouette placeholder prevents late ~2s pop-in */}
      {!isAssetReady ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-4 bottom-2 top-8 animate-pulse rounded-full bg-white/[0.04]"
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
            className="pointer-events-none absolute -top-6 right-4 z-40 rounded-2xl border border-pink-500/40 bg-[var(--color-panel)] px-3 py-1 font-mono text-xs font-bold text-pink-300 shadow-[0_0_20px_rgba(255,100,160,0.3)]"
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
              <span className="text-pink-400 drop-shadow-[0_0_8px_#ff6699]">♥</span>
            ) : p.type === "star" ? (
              <span className="text-yellow-300 drop-shadow-[0_0_10px_gold]">★</span>
            ) : p.type === "dizzy" ? (
              <span className="text-cyan-400 font-mono">@</span>
            ) : (
              <span className="text-white drop-shadow-[0_0_6px_white]">✦</span>
            )}
          </motion.div>
        ))}
      </div>

      {isChristmasActive() && isAssetReady ? (
        <motion.div
          key={`reality-cap-${boopCount}`}
          aria-hidden="true"
          initial={false}
          animate={
            boopCount > 0
              ? { y: [0, 3, -2, 0], rotate: [-12, -17, -8, -12] }
              : { y: 0, rotate: -12 }
          }
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="pointer-events-none absolute left-[49%] top-[1%] z-20 w-[48%] origin-bottom -translate-x-1/2"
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
