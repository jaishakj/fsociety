import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

// Web Audio API tactile sound synthesizer
function playMascotSound(type: "pop" | "surprise" | "chime" | "dizzy") {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const now = ctx.currentTime;

    if (type === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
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
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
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
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.28);
      });
    } else if (type === "dizzy") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.15);
      osc.frequency.linearRampToValueAtTime(340, now + 0.3);
      osc.frequency.linearRampToValueAtTime(120, now + 0.45);
      gain.gain.setValueAtTime(0.15, now);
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
  rotation: number;
  vr: number;
}

type ReactionMode = "normal" | "happy" | "surprised" | "starstruck" | "dizzy";

interface InteractiveHeroMascotProps {
  className?: string;
  title?: string;
}

export function InteractiveHeroMascot({ className = "", title = "FSOCIETY Mascot" }: InteractiveHeroMascotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Reaction & UI state
  const [reaction, setReaction] = useState<ReactionMode>("normal");
  const [boopCount, setBoopCount] = useState(0);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);

  // Particles
  const [particles, setParticles] = useState<Particle[]>([]);
  const particleIdRef = useRef(0);

  // Animation refs for 60fps/120fps physical simulation
  const stateRef = useRef({
    // Mouse coords relative to face
    targetEyeX: 0,
    targetEyeY: 0,
    currentEyeX: 0,
    currentEyeY: 0,

    // Mouse velocity for ear inertia
    lastMouseX: 0,
    mouseVelocityX: 0,

    // Ear spring physics (left & right)
    earAngleLeft: 0,
    earVelLeft: 0,
    earAngleRight: 0,
    earVelRight: 0,

    // Body squash and stretch
    squashX: 1,
    squashY: 1,
    squashVelX: 0,
    squashVelY: 0,

    // Breathing & idle loop
    time: 0,
    isBlinking: false,
    blinkProgress: 0,

    // Dizzy rotation
    dizzyAngle: 0,

    // Reaction mode
    reaction: "normal" as ReactionMode,
    heartPulse: 0,

    // Image loaded
    baseImg: null as HTMLImageElement | null,
    isLoaded: false,
  });

  const lastClickTimeRef = useRef(0);
  const rapidClickCountRef = useRef(0);
  const reactionTimeoutRef = useRef<number | null>(null);

  // Load master image with clean eye-less face
  useEffect(() => {
    const img = new Image();
    img.src = "/mascot-base.png";
    img.onload = () => {
      stateRef.current.baseImg = img;
      stateRef.current.isLoaded = true;
    };
    img.onerror = () => {
      // Fallback to hero-model.png if base is not ready
      const fallback = new Image();
      fallback.src = "/hero-model.png";
      fallback.onload = () => {
        stateRef.current.baseImg = fallback;
        stateRef.current.isLoaded = true;
      };
    };
  }, []);

  // Sync reaction state to animation ref
  useEffect(() => {
    stateRef.current.reaction = reaction;
  }, [reaction]);

  // Periodic natural blinking
  useEffect(() => {
    let blinkTimeout: number;

    const scheduleBlink = () => {
      const interval = Math.random() * 2600 + 2800; // Blink every 2.8 - 5.4s
      blinkTimeout = window.setTimeout(() => {
        stateRef.current.isBlinking = true;
        window.setTimeout(() => {
          stateRef.current.isBlinking = false;
          scheduleBlink();
        }, 120);
      }, interval);
    };

    scheduleBlink();
    return () => clearTimeout(blinkTimeout);
  }, []);

  // Periodic realistic ear twitches (like a live rabbit perking up)
  useEffect(() => {
    let twitchTimeout: number;

    const scheduleTwitch = () => {
      const interval = Math.random() * 3000 + 3500; // Twitch every 3.5 - 6.5s
      twitchTimeout = window.setTimeout(() => {
        if (stateRef.current.reaction === "normal") {
          // 50% chance left ear, 50% chance right ear
          if (Math.random() > 0.5) {
            stateRef.current.earVelLeft += (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 8 + 6);
          } else {
            stateRef.current.earVelRight += (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 8 + 6);
          }
        }
        scheduleTwitch();
      }, interval);
    };

    scheduleTwitch();
    return () => clearTimeout(twitchTimeout);
  }, []);

  // Pointer move handler (tracks mouse across screen)
  useEffect(() => {
    const onPointerMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const faceCenterX = rect.left + rect.width * 0.49;
      const faceCenterY = rect.top + rect.height * 0.49;

      const dx = e.clientX - faceCenterX;
      const dy = e.clientY - faceCenterY;
      const dist = Math.hypot(dx, dy) || 1;

      // Max eye socket limits
      const maxDistX = 13;
      const maxDistY = 9;

      stateRef.current.targetEyeX = (dx / dist) * Math.min(maxDistX, Math.abs(dx) / 16);
      stateRef.current.targetEyeY = (dy / dist) * Math.min(maxDistY, Math.abs(dy) / 16);

      // Track mouse velocity for organic ear spring inertia
      const vx = e.clientX - stateRef.current.lastMouseX;
      stateRef.current.lastMouseX = e.clientX;
      stateRef.current.mouseVelocityX = vx;

      // When cursor moves left/right quickly, ears lag behind and jiggle with inertia!
      if (Math.abs(vx) > 3) {
        const earImpulse = Math.max(-14, Math.min(14, -vx * 0.12));
        stateRef.current.earVelLeft += earImpulse;
        stateRef.current.earVelRight += earImpulse * 0.9;
      }
    };

    window.addEventListener("mousemove", onPointerMove, { passive: true });
    return () => window.removeEventListener("mousemove", onPointerMove);
  }, []);

  // Main Canvas Render & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const render = () => {
      const s = stateRef.current;
      s.time += 0.02;

      // Setup high-DPI canvas
      const dpr = window.devicePixelRatio || 1;
      const nativeW = 736;
      const nativeH = 981;

      if (canvas.width !== nativeW * dpr || canvas.height !== nativeH * dpr) {
        canvas.width = nativeW * dpr;
        canvas.height = nativeH * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, nativeW, nativeH);

      // ----------------------------------------------------
      // 1. PHYSICAL SPRING SIMULATION
      // ----------------------------------------------------
      // Ear spring constants
      const k = 0.07; // spring stiffness
      const d = 0.86; // damping factor

      // Left ear spring physics
      const forceLeft = -k * s.earAngleLeft;
      s.earVelLeft = (s.earVelLeft + forceLeft) * d;
      s.earAngleLeft += s.earVelLeft;

      // Right ear spring physics
      const forceRight = -k * s.earAngleRight;
      s.earVelRight = (s.earVelRight + forceRight) * d;
      s.earAngleRight += s.earVelRight;

      // Eye position lerp smoothing
      s.currentEyeX += (s.targetEyeX - s.currentEyeX) * 0.14;
      s.currentEyeY += (s.targetEyeY - s.currentEyeY) * 0.14;

      // Squash and stretch spring simulation
      const targetSquashX = 1;
      const targetSquashY = 1;
      const squashK = 0.14;
      const squashD = 0.82;

      s.squashVelX = (s.squashVelX + -squashK * (s.squashX - targetSquashX)) * squashD;
      s.squashVelY = (s.squashVelY + -squashK * (s.squashY - targetSquashY)) * squashD;
      s.squashX += s.squashVelX;
      s.squashY += s.squashVelY;

      // Organic subtle breathing cycle
      const breatheY = Math.sin(s.time * 2.2) * 0.01;
      const breatheX = -breatheY * 0.5;

      const totalScaleX = s.squashX + breatheX;
      const totalScaleY = s.squashY + breatheY;

      // ----------------------------------------------------
      // 2. DRAW MASCOT CHARACTER & CONTINUOUS EAR DEFORMATION
      // ----------------------------------------------------
      if (s.baseImg && s.isLoaded) {
        ctx.save();

        // Transform origin at base of feet (X=368, Y=900)
        const originX = nativeW * 0.5;
        const originY = 900;

        ctx.translate(originX, originY);

        // Dizzy wobble rotation
        if (s.reaction === "dizzy") {
          const wobble = Math.sin(s.time * 12) * 0.14;
          ctx.rotate(wobble);
        }

        ctx.scale(totalScaleX, totalScaleY);
        ctx.translate(-originX, -originY);

        // A. Draw Body, Head and Contact Shadow (y >= 320)
        // This is drawn as ONE unified, solid piece — NO ghost limbs!
        ctx.drawImage(s.baseImg, 0, 320, nativeW, nativeH - 320, 0, 320, nativeW, nativeH - 320);

        // B. Draw Deformed Ears (y < 320) using continuous horizontal slice physics!
        // This bends the ears seamlessly without any separate rectangular image seams!
        const earBaseY = 320;
        const earTopY = 70;
        const earHeight = earBaseY - earTopY;
        const numSlices = 50;
        const sliceH = earHeight / numSlices;

        for (let i = 0; i < numSlices; i++) {
          const sy = earTopY + i * sliceH;
          // Normalized height factor (0 at head connection, 1 at ear tip)
          const t = Math.max(0, Math.min(1, (earBaseY - sy) / earHeight));
          // Quadratic bend curve
          const bendFactor = Math.pow(t, 1.55);

          // Left Ear slice (x: 150 to 365)
          const leftOffset = s.earAngleLeft * bendFactor;
          ctx.drawImage(
            s.baseImg,
            150,
            sy,
            215,
            sliceH + 0.5,
            150 + leftOffset,
            sy,
            215,
            sliceH + 0.5
          );

          // Right Ear slice (x: 375 to 580)
          const rightOffset = s.earAngleRight * bendFactor;
          ctx.drawImage(
            s.baseImg,
            375,
            sy,
            205,
            sliceH + 0.5,
            375 + rightOffset,
            sy,
            205,
            sliceH + 0.5
          );
        }

        // ----------------------------------------------------
        // 3. DRAW DYNAMIC PROCEDURAL EYES (Gaze & Expressions)
        // ----------------------------------------------------
        const eyeW = 46;
        const eyeH = 94;

        // Left Eye center: (276.5, 489.5)
        const leftEyeX = 276.5 + s.currentEyeX;
        const leftEyeY = 489.5 + s.currentEyeY;

        // Right Eye center: (451.0, 488.0)
        const rightEyeX = 451.0 + s.currentEyeX;
        const rightEyeY = 488.0 + s.currentEyeY;

        const drawEye = (cx: number, cy: number) => {
          ctx.save();
          ctx.translate(cx, cy);

          if (s.reaction === "dizzy") {
            // Spiral dizzy eye
            ctx.rotate(s.time * 8);
            ctx.fillStyle = "#0b0b0e";
            ctx.font = "bold 44px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("@", 0, 0);
          } else if (s.reaction === "happy") {
            // Cute smiling arc eye (^ ^)
            ctx.strokeStyle = "#0b0b0e";
            ctx.lineWidth = 9;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, 10, 22, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            // Soft pink cheek blush
            ctx.fillStyle = "rgba(255, 60, 90, 0.28)";
            ctx.beginPath();
            ctx.ellipse(cx < nativeW * 0.5 ? -18 : 18, 48, 22, 10, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (s.reaction === "starstruck") {
            // Glowing golden star eye
            ctx.rotate(s.time * 4);
            ctx.fillStyle = "#ffea00";
            ctx.shadowColor = "#ffe600";
            ctx.shadowBlur = 18;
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
            // Glossy black vinyl eye with blink & specular highlights
            const blinkScale = s.isBlinking ? 0.08 : 1;
            ctx.scale(s.reaction === "surprised" ? 1.24 : 1, blinkScale);

            // Black vinyl pill socket
            ctx.fillStyle = "#0b0b0e";
            ctx.beginPath();
            ctx.roundRect(-eyeW * 0.5, -eyeH * 0.5, eyeW, eyeH, eyeW * 0.5);
            ctx.fill();

            // Primary specular highlight (top right)
            if (!s.isBlinking) {
              ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
              ctx.beginPath();
              ctx.ellipse(eyeW * 0.16, -eyeH * 0.24, 7.5, 13, Math.PI * 0.08, 0, Math.PI * 2);
              ctx.fill();

              // Secondary soft bounce reflection (bottom left)
              ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
              ctx.beginPath();
              ctx.ellipse(-eyeW * 0.18, eyeH * 0.22, 4.5, 7.5, -Math.PI * 0.08, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          ctx.restore();
        };

        drawEye(leftEyeX, leftEyeY);
        drawEye(rightEyeX, rightEyeY);

        // ----------------------------------------------------
        // 4. PROCEDURAL NEON HEART PULSE
        // ----------------------------------------------------
        // Heart center: (430.5, 668.5)
        const heartX = 430.5;
        const heartY = 668.5;
        const pulse = Math.sin(s.time * 3.5) * 0.15 + 0.85;
        const heartGlowR = s.reaction === "happy" || s.reaction === "starstruck" ? 55 : 36 * pulse;

        const heartGrad = ctx.createRadialGradient(heartX, heartY, 0, heartX, heartY, heartGlowR);
        heartGrad.addColorStop(0, "rgba(255, 245, 60, 0.75)");
        heartGrad.addColorStop(0.5, "rgba(255, 220, 0, 0.25)");
        heartGrad.addColorStop(1, "rgba(255, 200, 0, 0)");

        ctx.fillStyle = heartGrad;
        ctx.beginPath();
        ctx.arc(heartX, heartY, heartGlowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Spawn floating particles
  const spawnParticles = useCallback((type: Particle["type"], count = 6) => {
    const newItems: Particle[] = [];
    for (let i = 0; i < count; i++) {
      newItems.push({
        id: ++particleIdRef.current,
        x: 48 + (Math.random() - 0.5) * 32,
        y: 58 + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 55,
        vy: -Math.random() * 85 - 45,
        type,
        scale: Math.random() * 0.4 + 0.85,
        rotation: (Math.random() - 0.5) * 40,
        vr: (Math.random() - 0.5) * 8,
      });
    }
    setParticles((prev) => [...prev.slice(-16), ...newItems]);
  }, []);

  // Interactive Boop Handler (squash, stretch, ear springs, audio, and reactions)
  const handleBoop = () => {
    const s = stateRef.current;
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

      // Ears wobble intensely
      s.earVelLeft += 24;
      s.earVelRight -= 24;

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 2000);
      return;
    }

    // Physical Squash & Stretch impulse on click
    s.squashY = 0.84; // compress down into contact shadow
    s.squashX = 1.14; // expand horizontally
    s.squashVelY = 0.08;

    // Ears react with dynamic spring impulse
    s.earVelLeft += (Math.random() > 0.5 ? 1 : -1) * 16;
    s.earVelRight += (Math.random() > 0.5 ? 1 : -1) * 16;

    // Cycle through fun reactions:
    const cycle = (boopCount % 3) + 1;

    if (cycle === 1) {
      // Reaction 1: Neon Love
      setReaction("happy");
      setSpeechBubble("<3");
      playMascotSound("pop");
      spawnParticles("heart", 7);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1200);
    } else if (cycle === 2) {
      // Reaction 2: Surprised Hop (ears perk straight up!)
      setReaction("surprised");
      setSpeechBubble("!");
      playMascotSound("surprise");
      s.earVelLeft -= 18;
      s.earVelRight += 18;

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1100);
    } else {
      // Reaction 3: Starstruck Sparkle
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
              scale: p.scale * 1.35,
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

      {/* Professional Canvas Viewport */}
      <canvas
        ref={canvasRef}
        className="h-full w-full object-contain object-bottom drop-shadow-[0_25px_40px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:scale-[1.01]"
        style={{ width: "100%", height: "100%" }}
        aria-label={title}
      />
    </div>
  );
}
