import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: "heart" | "star" | "sparkle" | "dizzy";
  scale: number;
}

// Synthesize pleasant, playful web audio effects on click
function playMascotSound(type: "pop" | "surprise" | "chime" | "dizzy") {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const now = ctx.currentTime;

    if (type === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "surprise") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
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
        gain.gain.setValueAtTime(0.12, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.25);
      });
    } else if (type === "dizzy") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.15);
      osc.frequency.linearRampToValueAtTime(320, now + 0.3);
      osc.frequency.linearRampToValueAtTime(120, now + 0.45);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch {
    // AudioContext blocked or unsupported; silent fallback
  }
}

type ReactionMode = "normal" | "happy" | "surprised" | "starstruck" | "dizzy";

interface InteractiveHeroMascotProps {
  className?: string;
  title?: string;
}

export function InteractiveHeroMascot({ className = "", title = "FSOCIETY Mascot" }: InteractiveHeroMascotProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Eye position offsets
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const eyeOffsetRef = useRef({ x: 0, y: 0 });
  const targetEyeRef = useRef({ x: 0, y: 0 });

  // Blinking and expression state
  const [isBlinking, setIsBlinking] = useState(false);
  const [reaction, setReaction] = useState<ReactionMode>("normal");
  const [boopCount, setBoopCount] = useState(0);
  const [heartGlow, setHeartGlow] = useState(false);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);

  // Arm wave / animation state
  const [armWave, setArmWave] = useState(false);

  // Particles
  const [particles, setParticles] = useState<Particle[]>([]);
  const particleIdRef = useRef(0);

  // Click timing tracking
  const lastClickTimeRef = useRef(0);
  const rapidClickCountRef = useRef(0);
  const reactionTimeoutRef = useRef<number | null>(null);

  // Cursor tracking loop
  useEffect(() => {
    let animId: number;

    const onPointerMove = (e: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      // Center of the face (roughly 50% X, 50% Y of container)
      const faceCenterX = rect.left + rect.width * 0.49;
      const faceCenterY = rect.top + rect.height * 0.5;

      const dx = e.clientX - faceCenterX;
      const dy = e.clientY - faceCenterY;
      const dist = Math.hypot(dx, dy) || 1;

      // Max eye travel distance in pixels (clamped so eyes stay in sockets)
      const maxDistX = 12;
      const maxDistY = 9;

      const clampedX = (dx / dist) * Math.min(maxDistX, Math.abs(dx) / 18);
      const clampedY = (dy / dist) * Math.min(maxDistY, Math.abs(dy) / 18);

      targetEyeRef.current = { x: clampedX, y: clampedY };
    };

    // Smooth animation loop for physics-based eye tracking
    const updateFrame = () => {
      // Lerp smoothing
      const cur = eyeOffsetRef.current;
      const target = targetEyeRef.current;
      cur.x += (target.x - cur.x) * 0.14;
      cur.y += (target.y - cur.y) * 0.14;

      setEyeOffset({ x: cur.x, y: cur.y });
      animId = requestAnimationFrame(updateFrame);
    };

    window.addEventListener("mousemove", onPointerMove, { passive: true });
    animId = requestAnimationFrame(updateFrame);

    return () => {
      window.removeEventListener("mousemove", onPointerMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  // Periodic natural blinking
  useEffect(() => {
    let blinkTimeout: number;

    const scheduleBlink = () => {
      const interval = Math.random() * 2500 + 3000; // Blink every 3-5.5s
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 130);
      }, interval);
    };

    scheduleBlink();
    return () => clearTimeout(blinkTimeout);
  }, []);

  // Spawn floating particles
  const spawnParticles = useCallback((type: Particle["type"], count = 5) => {
    const newItems: Particle[] = [];
    for (let i = 0; i < count; i++) {
      newItems.push({
        id: ++particleIdRef.current,
        x: 48 + (Math.random() - 0.5) * 30, // percent
        y: 60 + (Math.random() - 0.5) * 15, // near heart/head
        vx: (Math.random() - 0.5) * 60,
        vy: -Math.random() * 80 - 40,
        type,
        scale: Math.random() * 0.4 + 0.8,
      });
    }
    setParticles((prev) => [...prev.slice(-15), ...newItems]);
  }, []);

  // Handle Mascot Clicks (Interactive Multi-Stage Reactions)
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

    // Easter Egg: Rapid clicks (4+) trigger DIZZY mode!
    if (rapidClickCountRef.current >= 4) {
      setReaction("dizzy");
      setSpeechBubble("WHOA DIZZY!! @@");
      playMascotSound("dizzy");
      spawnParticles("dizzy", 6);
      rapidClickCountRef.current = 0;

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1900);
      return;
    }

    // Otherwise cycle through fun reactions:
    const cycle = (boopCount % 3) + 1;

    if (cycle === 1) {
      // Reaction 1: Neon Love
      setReaction("happy");
      setHeartGlow(true);
      setSpeechBubble("<3");
      playMascotSound("pop");
      spawnParticles("heart", 6);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setHeartGlow(false);
        setSpeechBubble(null);
      }, 1200);
    } else if (cycle === 2) {
      // Reaction 2: Surprised / Curious Hop
      setReaction("surprised");
      setSpeechBubble("!");
      playMascotSound("surprise");
      setArmWave(true);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
        setArmWave(false);
      }, 1100);
    } else {
      // Reaction 3: Starstruck Sparkle
      setReaction("starstruck");
      setHeartGlow(true);
      setSpeechBubble("*_*");
      playMascotSound("chime");
      spawnParticles("star", 7);
      setArmWave(true);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setHeartGlow(false);
        setSpeechBubble(null);
        setArmWave(false);
      }, 1300);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`group relative aspect-[3/4] w-full max-w-[22rem] sm:max-w-sm flex items-end justify-center select-none cursor-pointer ${className}`}
      onClick={handleBoop}
      title="Click to interact with the FSOCIETY Mascot!"
    >
      {/* Interactive Boop Hint Pill */}
      <div className="pointer-events-none absolute -top-8 z-30 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/70 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--color-signal)] backdrop-blur transition-opacity duration-300 group-hover:scale-105">
        <span className="inline-block h-1.5 w-1.5 animate-ping rounded-full bg-[var(--color-signal)]" />
        <span>{boopCount === 0 ? "Click to Boop" : `Booped ${boopCount}x`}</span>
      </div>

      {/* Floating Speech / Emoji Bubble */}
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

      {/* Floating Particles (Hearts, Stars) */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 1, x: `${p.x}%`, y: `${p.y}%`, scale: p.scale }}
            animate={{
              opacity: 0,
              x: `${p.x + p.vx * 0.4}%`,
              y: `${p.y + p.vy * 0.4}%`,
              scale: p.scale * 1.3,
            }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            className="absolute text-sm font-bold"
          >
            {p.type === "heart" ? (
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

      {/* Main Mascot Stage with Squash, Bounce & Dizzy animations */}
      <motion.div
        className="relative h-full w-full flex items-end justify-center"
        animate={
          reaction === "dizzy"
            ? {
                rotateZ: [-10, 10, -8, 8, -4, 4, 0],
                x: [-6, 6, -5, 5, 0],
                transition: { duration: 1.8, repeat: Infinity, ease: "easeInOut" },
              }
            : reaction === "surprised"
            ? {
                y: [0, -22, -6, 0],
                scale: [1, 1.05, 0.98, 1],
                transition: { duration: 0.45, ease: "easeOut" },
              }
            : reaction === "happy" || reaction === "starstruck"
            ? {
                scaleX: [1, 1.12, 0.96, 1.02, 1],
                scaleY: [1, 0.88, 1.05, 0.98, 1],
                transition: { duration: 0.5, ease: "easeInOut" },
              }
            : {
                // Natural gentle idle breathing
                scaleY: [1, 1.012, 1],
                transition: { duration: 3.8, repeat: Infinity, ease: "easeInOut" },
              }
        }
      >
        {/* Layer 1: Base Body with Clean Inpainted Face & Studio Shadow */}
        <img
          src="/mascot-base.png"
          alt={title}
          className="relative z-10 h-full w-full object-contain object-bottom drop-shadow-[0_25px_40px_rgba(0,0,0,0.7)]"
          draggable={false}
          onError={(e) => {
            // Fallback to hero-model.png if base is ever missing
            (e.target as HTMLImageElement).src = "/hero-model.png";
          }}
        />

        {/* Layer 2: Interactive Eyes Container positioned over the face */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* LEFT EYE (Viewer's Left): center at 37.57% X, 49.9% Y */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: "37.57%",
              top: "49.9%",
              width: "7.5%",
              height: "10.2%",
            }}
          >
            {reaction === "dizzy" ? (
              // Spiral dizzy eyes
              <div className="h-full w-full animate-spin flex items-center justify-center font-mono text-xl font-black text-black">
                @
              </div>
            ) : reaction === "happy" ? (
              // Smiling closed arc eye (^ ^)
              <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
                <path d="M 5 28 Q 20 10 35 28" fill="none" stroke="#0b0b0e" strokeWidth="6" strokeLinecap="round" />
              </svg>
            ) : reaction === "starstruck" ? (
              // Glowing yellow star eye
              <div className="h-full w-full animate-pulse flex items-center justify-center text-yellow-400 drop-shadow-[0_0_8px_gold] text-2xl font-black">
                ★
              </div>
            ) : (
              // Realistic Glossy Vinyl Eye with Smooth Cursor Tracking & Blink
              <div
                className="relative h-full w-full transition-transform"
                style={{
                  transform: isBlinking
                    ? "scaleY(0.08)"
                    : `translate(${eyeOffset.x}px, ${eyeOffset.y}px)${
                        reaction === "surprised" ? " scale(1.22)" : ""
                      }`,
                  transitionDuration: isBlinking ? "90ms" : "0ms",
                }}
              >
                {/* Black vinyl pill */}
                <div className="h-full w-full rounded-full bg-[#0b0b0e] shadow-[inset_0_2px_4px_rgba(255,255,255,0.2),0_4px_8px_rgba(0,0,0,0.5)]">
                  {/* Glossy specular highlight catchlight */}
                  <div className="absolute right-[22%] top-[16%] h-[28%] w-[32%] rounded-full bg-white/90 blur-[0.4px]" />
                  {/* Subtle secondary reflection */}
                  <div className="absolute bottom-[20%] left-[24%] h-[15%] w-[18%] rounded-full bg-white/30" />
                </div>
              </div>
            )}
          </div>

          {/* RIGHT EYE (Viewer's Right): center at 61.28% X, 49.75% Y */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{
              left: "61.28%",
              top: "49.75%",
              width: "7.5%",
              height: "10.2%",
            }}
          >
            {reaction === "dizzy" ? (
              // Spiral dizzy eye
              <div className="h-full w-full animate-spin flex items-center justify-center font-mono text-xl font-black text-black">
                @
              </div>
            ) : reaction === "happy" ? (
              // Smiling closed arc eye (^ ^)
              <svg viewBox="0 0 40 40" className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
                <path d="M 5 28 Q 20 10 35 28" fill="none" stroke="#0b0b0e" strokeWidth="6" strokeLinecap="round" />
              </svg>
            ) : reaction === "starstruck" ? (
              // Glowing yellow star eye
              <div className="h-full w-full animate-pulse flex items-center justify-center text-yellow-400 drop-shadow-[0_0_8px_gold] text-2xl font-black">
                ★
              </div>
            ) : (
              // Realistic Glossy Vinyl Eye with Smooth Cursor Tracking & Blink
              <div
                className="relative h-full w-full transition-transform"
                style={{
                  transform: isBlinking
                    ? "scaleY(0.08)"
                    : `translate(${eyeOffset.x}px, ${eyeOffset.y}px)${
                        reaction === "surprised" ? " scale(1.22)" : ""
                      }`,
                  transitionDuration: isBlinking ? "90ms" : "0ms",
                }}
              >
                {/* Black vinyl pill */}
                <div className="h-full w-full rounded-full bg-[#0b0b0e] shadow-[inset_0_2px_4px_rgba(255,255,255,0.2),0_4px_8px_rgba(0,0,0,0.5)]">
                  {/* Glossy specular highlight catchlight */}
                  <div className="absolute right-[22%] top-[16%] h-[28%] w-[32%] rounded-full bg-white/90 blur-[0.4px]" />
                  {/* Subtle secondary reflection */}
                  <div className="absolute bottom-[20%] left-[24%] h-[15%] w-[18%] rounded-full bg-white/30" />
                </div>
              </div>
            )}
          </div>

          {/* Layer 3: Animated Glowing Neon Heart on Chest */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: "58.5%",
              top: "68.1%",
              width: "9.5%",
              height: "9.2%",
            }}
          >
            <motion.div
              animate={
                heartGlow
                  ? { scale: [1, 1.45, 1.2], opacity: [0.9, 1, 0.95] }
                  : { scale: [1, 1.12, 1], opacity: [0.75, 1, 0.75] }
              }
              transition={{
                duration: heartGlow ? 0.35 : 1.8,
                repeat: heartGlow ? 1 : Infinity,
                ease: "easeInOut",
              }}
              className="h-full w-full rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(255,245,60,0.85) 0%, rgba(255,230,0,0.3) 55%, transparent 75%)",
                filter: heartGlow
                  ? "drop-shadow(0 0 16px rgba(255,240,40,1)) drop-shadow(0 0 30px rgba(255,220,0,0.8))"
                  : "drop-shadow(0 0 6px rgba(255,240,40,0.6))",
              }}
            />
          </div>

          {/* Layer 4: Smooth Hand Sway Animations */}
          {/* Left Arm (Viewer's Left): Gentle idle swaying & bobbing */}
          <motion.div
            className="absolute pointer-events-none"
            style={{
              left: "22.5%",
              top: "60.5%",
              width: "11%",
              height: "20%",
              transformOrigin: "top right",
            }}
            animate={
              armWave
                ? { rotate: [-10, 18, -10, 15, 0], y: [-2, -10, -2] }
                : { rotate: [-2, 3, -2], y: [0, 3, 0] }
            }
            transition={{
              duration: armWave ? 0.6 : 3.2,
              repeat: armWave ? 0 : Infinity,
              ease: "easeInOut",
            }}
          >
            <img
              src="/mascot-arm-left.png"
              alt=""
              className="h-full w-full object-contain filter drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]"
              draggable={false}
              onError={(e) => {
                (e.target as HTMLElement).style.display = "none";
              }}
            />
          </motion.div>

          {/* Right Arm (Viewer's Right): Gentle opposing sway */}
          <motion.div
            className="absolute pointer-events-none"
            style={{
              left: "66.5%",
              top: "60.5%",
              width: "11%",
              height: "20%",
              transformOrigin: "top left",
            }}
            animate={
              armWave
                ? { rotate: [10, -18, 10, -15, 0], y: [-2, -10, -2] }
                : { rotate: [2, -3, 2], y: [0, 3, 0] }
            }
            transition={{
              duration: armWave ? 0.6 : 3.6,
              repeat: armWave ? 0 : Infinity,
              ease: "easeInOut",
              delay: 0.2, // Phase offset for organic feel
            }}
          >
            <img
              src="/mascot-arm-right.png"
              alt=""
              className="h-full w-full object-contain filter drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)]"
              draggable={false}
              onError={(e) => {
                (e.target as HTMLElement).style.display = "none";
              }}
            />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
