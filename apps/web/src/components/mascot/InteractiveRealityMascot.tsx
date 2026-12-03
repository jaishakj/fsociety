import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

// Web Audio API tactile sound synthesizer for Reality Cyber Mascot
function playRealitySound(type: "pop" | "surprise" | "chime" | "dizzy") {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const now = ctx.currentTime;

    if (type === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.08);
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
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(960, now + 0.14);
      gain.gain.setValueAtTime(0.18, now);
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
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.15);
      osc.frequency.linearRampToValueAtTime(360, now + 0.3);
      osc.frequency.linearRampToValueAtTime(130, now + 0.45);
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
  type: "heart" | "star" | "dizzy" | "gear" | "sparkle";
  scale: number;
}

type ReactionMode = "normal" | "happy" | "surprised" | "starstruck" | "dizzy";

interface InteractiveRealityMascotProps {
  className?: string;
  title?: string;
}

export function InteractiveRealityMascot({ className = "", title = "Reality Mascot" }: InteractiveRealityMascotProps) {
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

    // Mouse velocity for hair/cloud puffs inertia
    lastMouseX: 0,
    mouseVelocityX: 0,

    // Cloud hair & ear spring physics
    hairAngle: 0,
    hairVel: 0,

    // Gear rotation
    gearRotation: 0,
    gearTargetRotation: 0,
    gearSpinVel: 0,

    // Body squash and stretch
    squashX: 1,
    squashY: 1,
    squashVelX: 0,
    squashVelY: 0,

    // Breathing & idle loop
    time: 0,
    isBlinking: false,

    // Reaction mode
    reaction: "normal" as ReactionMode,

    // Image loaded
    baseImg: null as HTMLImageElement | null,
    gearImg: null as HTMLImageElement | null,
    isLoaded: false,
  });

  const lastClickTimeRef = useRef(0);
  const rapidClickCountRef = useRef(0);
  const reactionTimeoutRef = useRef<number | null>(null);

  // Load master image and gear asset
  useEffect(() => {
    let loadedCount = 0;
    const checkAllLoaded = () => {
      loadedCount++;
      if (loadedCount >= 2) {
        stateRef.current.isLoaded = true;
      }
    };

    const base = new Image();
    base.src = "/reality-mascot-base.png";
    base.onload = () => {
      stateRef.current.baseImg = base;
      checkAllLoaded();
    };
    base.onerror = () => {
      const fallback = new Image();
      fallback.src = "/reality-hero.jpg";
      fallback.onload = () => {
        stateRef.current.baseImg = fallback;
        checkAllLoaded();
      };
    };

    const gear = new Image();
    gear.src = "/reality-gear.png";
    gear.onload = () => {
      stateRef.current.gearImg = gear;
      checkAllLoaded();
    };
    gear.onerror = () => {
      checkAllLoaded();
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

  // Periodic realistic cloud hair twitches / wind sways
  useEffect(() => {
    let twitchTimeout: number;

    const scheduleTwitch = () => {
      const interval = Math.random() * 3200 + 3500;
      twitchTimeout = window.setTimeout(() => {
        if (stateRef.current.reaction === "normal") {
          stateRef.current.hairVel += (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 6 + 5);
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
      const faceCenterX = rect.left + rect.width * 0.48;
      const faceCenterY = rect.top + rect.height * 0.45;

      const dx = e.clientX - faceCenterX;
      const dy = e.clientY - faceCenterY;
      const dist = Math.hypot(dx, dy) || 1;

      // Max eye socket limits inside pink frames
      const maxDistX = 11;
      const maxDistY = 8;

      stateRef.current.targetEyeX = (dx / dist) * Math.min(maxDistX, Math.abs(dx) / 16);
      stateRef.current.targetEyeY = (dy / dist) * Math.min(maxDistY, Math.abs(dy) / 16);

      // Track mouse velocity for organic hair/cloud spring inertia
      const vx = e.clientX - stateRef.current.lastMouseX;
      stateRef.current.lastMouseX = e.clientX;
      stateRef.current.mouseVelocityX = vx;

      if (Math.abs(vx) > 3) {
        const hairImpulse = Math.max(-12, Math.min(12, -vx * 0.1));
        stateRef.current.hairVel += hairImpulse;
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
      const nativeW = 592;
      const nativeH = 1024;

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
      // Hair spring constants
      const k = 0.07;
      const d = 0.86;

      const forceHair = -k * s.hairAngle;
      s.hairVel = (s.hairVel + forceHair) * d;
      s.hairAngle += s.hairVel;

      // Gear rotation physics
      s.gearSpinVel *= 0.94;
      s.gearRotation += s.gearSpinVel + 0.005; // gentle ambient turn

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
      // 2. DRAW MASCOT CHARACTER & CONTINUOUS CLOUD HAIR DEFORMATION
      // ----------------------------------------------------
      if (s.baseImg && s.isLoaded) {
        ctx.save();

        // Transform origin at base of sneakers (X=296, Y=990)
        const originX = nativeW * 0.5;
        const originY = 990;

        ctx.translate(originX, originY);

        // Dizzy wobble rotation
        if (s.reaction === "dizzy") {
          const wobble = Math.sin(s.time * 12) * 0.14;
          ctx.rotate(wobble);
        }

        ctx.scale(totalScaleX, totalScaleY);
        ctx.translate(-originX, -originY);

        // A. Draw Body, Head, Hoodie and Contact Shadow (y >= 260)
        ctx.drawImage(s.baseImg, 0, 260, nativeW, nativeH - 260, 0, 260, nativeW, nativeH - 260);

        // B. Draw Deformed Cloud Hair Puffs (y < 260) using continuous horizontal slice physics!
        const hairBaseY = 260;
        const hairTopY = 25;
        const hairHeight = hairBaseY - hairTopY;
        const numSlices = 48;
        const sliceH = hairHeight / numSlices;

        for (let i = 0; i < numSlices; i++) {
          const sy = hairTopY + i * sliceH;
          const t = Math.max(0, Math.min(1, (hairBaseY - sy) / hairHeight));
          const bendFactor = Math.pow(t, 1.5);
          const hairOffset = s.hairAngle * bendFactor;

          ctx.drawImage(
            s.baseImg,
            0,
            sy,
            nativeW,
            sliceH + 0.5,
            hairOffset,
            sy,
            nativeW,
            sliceH + 0.5
          );
        }

        // ----------------------------------------------------
        // 3. DRAW DYNAMIC PROCEDURAL EYES (Gaze, Depth & Expressions)
        // ----------------------------------------------------
        // Center coordinates of the character's eye frames:
        const leftSocketX = 220.0;
        const leftSocketY = 447.0;
        const rightSocketX = 358.0;
        const rightSocketY = 447.0;

        // Inner eye frame dimensions:
        const socketW = 46;
        const socketH = 44;

        // Pupil dimensions:
        const pupilW = 26;
        const pupilH = 34;
        const maxGazeX = 9.0;
        const maxGazeY = 7.0;

        // Smooth gaze tracking clamped to socket:
        const gazeX = Math.max(-maxGazeX, Math.min(maxGazeX, s.currentEyeX));
        const gazeY = Math.max(-maxGazeY, Math.min(maxGazeY, s.currentEyeY));

        const drawEye = (socketCenterX: number, socketCenterY: number, isRight: boolean) => {
          ctx.save();
          ctx.translate(socketCenterX, socketCenterY);

          // 1. Clip everything strictly inside the character's pink eye frame socket!
          // This guarantees that animated pupils, lids, and effects stay naturally seated inside the frame!
          ctx.beginPath();
          ctx.roundRect(-socketW * 0.5, -socketH * 0.5, socketW, socketH, [13, 13, 20, 20]);
          ctx.clip();

          // 2. Soft atmospheric ambient occlusion shadow under the bangs
          const bgGrad = ctx.createLinearGradient(0, -socketH * 0.5, 0, socketH * 0.5);
          bgGrad.addColorStop(0, "rgba(8, 7, 12, 0.45)");
          bgGrad.addColorStop(1, "rgba(25, 20, 28, 0.05)");
          ctx.fillStyle = bgGrad;
          ctx.fillRect(-socketW * 0.5, -socketH * 0.5, socketW, socketH);

          // 3. Render Expression / Pupil
          if (s.reaction === "dizzy") {
            // Hypnotic rotating cyber spiral
            ctx.save();
            ctx.rotate(s.time * 8);
            ctx.strokeStyle = "#ff4081";
            ctx.shadowColor = "#00e5ff";
            ctx.shadowBlur = 12;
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
          } else if (s.reaction === "happy") {
            // Cute glowing smiling arc (^ ^)
            ctx.strokeStyle = "#ff77a8";
            ctx.shadowColor = "#ff4081";
            ctx.shadowBlur = 14;
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(0, 4, 15, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            // Soft pink blush on cheek below socket
            ctx.fillStyle = "rgba(255, 75, 140, 0.35)";
            ctx.beginPath();
            ctx.ellipse(isRight ? 18 : -18, 24, 20, 9, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (s.reaction === "starstruck") {
            // Glowing golden/neon-pink rotating star
            ctx.save();
            ctx.rotate(s.time * 4);
            ctx.fillStyle = "#ffea00";
            ctx.shadowColor = "#ff77a8";
            ctx.shadowBlur = 18;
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
            // High-fidelity 3D Cyber-Vinyl Gaze Tracking Eye
            ctx.save();
            ctx.translate(gazeX, gazeY);

            const isSurprised = s.reaction === "surprised";
            const scale = isSurprised ? 1.18 : 1.0;
            ctx.scale(scale, scale);

            // A. Deep obsidian pupil capsule
            const pupilGrad = ctx.createLinearGradient(0, -pupilH * 0.5, 0, pupilH * 0.5);
            pupilGrad.addColorStop(0, "#0c0a10");
            pupilGrad.addColorStop(0.5, "#15101a");
            pupilGrad.addColorStop(1, "#230e1d");
            ctx.fillStyle = pupilGrad;
            ctx.beginPath();
            ctx.roundRect(-pupilW * 0.5, -pupilH * 0.5, pupilW, pupilH, pupilW * 0.5);
            ctx.fill();

            // B. Luminescent cyber-pink inner iris ring
            ctx.strokeStyle = "rgba(255, 95, 160, 0.7)";
            ctx.lineWidth = 1.8;
            ctx.shadowColor = "#ff4081";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.roundRect(-pupilW * 0.5 + 1.2, -pupilH * 0.5 + 1.2, pupilW - 2.4, pupilH - 2.4, (pupilW - 2.4) * 0.5);
            ctx.stroke();
            ctx.shadowBlur = 0; // reset shadow

            // C. Deep core aperture dot
            ctx.fillStyle = "#040306";
            ctx.beginPath();
            ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();

            // D. Primary studio specular catchlight (top-right curved capsule)
            ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
            ctx.beginPath();
            ctx.ellipse(pupilW * 0.22, -pupilH * 0.22, 3.8, 6.2, Math.PI * 0.12, 0, Math.PI * 2);
            ctx.fill();

            // E. Secondary ambient rim reflection (bottom-left)
            ctx.fillStyle = "rgba(255, 140, 190, 0.45)";
            ctx.beginPath();
            ctx.ellipse(-pupilW * 0.22, pupilH * 0.22, 2.2, 4.0, -Math.PI * 0.12, 0, Math.PI * 2);
            ctx.fill();

            // F. Micro catchlight sparkle
            ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
            ctx.beginPath();
            ctx.arc(-pupilW * 0.15, -pupilH * 0.32, 1.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();

            // 4. Organic smooth eyelid blink (drapes down naturally from under bangs)
            if (s.isBlinking) {
              ctx.fillStyle = "#18141e";
              ctx.beginPath();
              ctx.rect(-socketW * 0.5 - 2, -socketH * 0.5 - 2, socketW + 4, socketH * 0.88);
              ctx.fill();

              // Stylized eyelid crease line with soft pink accent
              ctx.strokeStyle = "rgba(255, 120, 170, 0.75)";
              ctx.lineWidth = 2.5;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(-socketW * 0.4, socketH * 0.38);
              ctx.quadraticCurveTo(0, socketH * 0.44, socketW * 0.4, socketH * 0.38);
              ctx.stroke();
            }
          }

          ctx.restore();
        };

        drawEye(leftSocketX, leftSocketY, false);
        drawEye(rightSocketX, rightSocketY, true);

        // ----------------------------------------------------
        // 4. CHEST MECHANICAL GEAR ROTATION & DIRECTIONAL SHADOW
        // ----------------------------------------------------
        // True geometric center: (284.5, 622.7)
        if (s.gearImg) {
          ctx.save();
          ctx.translate(284.5, 622.7);
          ctx.rotate(s.gearRotation);

          // Realistic directional contact drop shadow onto hoodie
          ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
          ctx.shadowBlur = 9;
          ctx.shadowOffsetX = 1;
          ctx.shadowOffsetY = 4;

          // Reactive cyber bloom on happy/starstruck clicks
          if (s.reaction === "happy" || s.reaction === "starstruck") {
            ctx.shadowColor = "rgba(255, 90, 160, 0.95)";
            ctx.shadowBlur = 28;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
          }

          ctx.drawImage(s.gearImg, -70, -70, 140, 140);
          ctx.restore();
        }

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
        y: 55 + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 55,
        vy: -Math.random() * 85 - 45,
        type,
        scale: Math.random() * 0.4 + 0.85,
      });
    }
    setParticles((prev) => [...prev.slice(-16), ...newItems]);
  }, []);

  // Interactive Boop Handler (squash, stretch, gear spin, sound, and reactions)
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
      setSpeechBubble("SYSTEM OVERHEAT @@");
      playRealitySound("dizzy");
      spawnParticles("dizzy", 6);
      rapidClickCountRef.current = 0;

      // Hair wobbles
      s.hairVel += 24;
      s.gearSpinVel += 0.8;

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 2000);
      return;
    }

    // Physical Squash & Stretch impulse on click
    s.squashY = 0.85; // compress down into sneakers
    s.squashX = 1.12;
    s.squashVelY = 0.08;

    // Hair spring reaction
    s.hairVel += (Math.random() > 0.5 ? 1 : -1) * 15;

    // Spin gear on click
    s.gearSpinVel += 0.35;

    // Cycle through fun reactions:
    const cycle = (boopCount % 3) + 1;

    if (cycle === 1) {
      // Reaction 1: Cyber Bloom
      setReaction("happy");
      setSpeechBubble("<3");
      playRealitySound("pop");
      spawnParticles("heart", 7);

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1200);
    } else if (cycle === 2) {
      // Reaction 2: Surprised Hop
      setReaction("surprised");
      setSpeechBubble("!");
      playRealitySound("surprise");
      s.hairVel -= 18;

      reactionTimeoutRef.current = window.setTimeout(() => {
        setReaction("normal");
        setSpeechBubble(null);
      }, 1100);
    } else {
      // Reaction 3: Starstruck Gear Overdrive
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
      className={`group relative aspect-[9/16] w-full max-w-[19rem] sm:max-w-xs flex items-end justify-center select-none cursor-pointer ${className}`}
      onClick={handleBoop}
      title="Click to interact with the Reality Mascot!"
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
            className="pointer-events-none absolute -top-6 right-6 z-40 rounded-2xl border border-pink-500/40 bg-[var(--color-panel)] px-3 py-1 font-mono text-xs font-bold text-pink-300 shadow-[0_0_20px_rgba(255,100,160,0.3)]"
          >
            {speechBubble}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Floating Particles */}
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
