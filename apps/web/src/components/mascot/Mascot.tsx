import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { SantaCap } from "@/components/christmas/ChristmasAssets";
import { isChristmasActive } from "@/config/christmasTheme";

const DIRECTIONS = [
  "up-left",
  "up",
  "up-right",
  "left",
  "center",
  "right",
  "down-left",
  "down",
  "down-right",
] as const;

const REACTIONS = [
  "blink",
  "heart",
  "sparkle",
  "surprised",
  "wink",
  "bashful",
  "sleepy",
  "dizzy",
  "delighted",
] as const;

type Direction = (typeof DIRECTIONS)[number];
type Reaction = (typeof REACTIONS)[number];

// Clockwise from the right, matching atan2 with y pointing down.
const CLOCKWISE: Direction[] = [
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
];
const SECTOR = (Math.PI * 2) / CLOCKWISE.length;
const HYSTERESIS = 0.12;
const DEAD_ZONE = 70;

const PAYOFFS: Reaction[] = ["heart", "sparkle", "delighted"];
const BOOP_PAYOFF = 120;
const BOOP_END = 560;
const SQUASH_MS = 420;
const DIZZY_AFTER = 4;
const DIZZY_WINDOW = 1600;
const DIZZY_END = 1100;
const CROSSFADE_MS = 150;

const SQUASH: Keyframe[] = [
  { transform: "scale(1, 1)", easing: "ease-in" },
  { transform: "scale(1.10, 0.86)", offset: 0.18, easing: "ease-out" },
  { transform: "scale(0.95, 1.08)", offset: 0.45, easing: "ease-in-out" },
  { transform: "scale(1.03, 0.97)", offset: 0.72, easing: "ease-in-out" },
  { transform: "scale(1, 1)" },
];

function cell(index: number): CSSProperties {
  return { backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%` };
}

function wrap(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

const layerBase: CSSProperties = {
  position: "absolute",
  inset: 0,
  backgroundSize: "300% 300%",
  backgroundRepeat: "no-repeat",
};

export type MascotProps = {
  /** The 3x3 sheet of head directions. A served path, or an imported image. */
  directions: string;
  /** The 3x3 sheet of expressions. */
  reactions: string;
  size?: number;
  className?: string;
  /** What a screen reader calls it. */
  label?: string;
};

export function Mascot(props: MascotProps) {
  const { directions, reactions, size = 140, className, label = "FSOCIETY mascot" } = props;

  const buttonRef = useRef<HTMLButtonElement>(null);
  const squashRef = useRef<HTMLSpanElement>(null);
  const timersRef = useRef<number[]>([]);
  const boopsRef = useRef({ count: 0, at: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  // Two-layer crossfade buffers for smooth ~150ms cell transitions
  const [dirSlots, setDirSlots] = useState<{
    active: 0 | 1;
    pair: [Direction, Direction];
  }>({ active: 0, pair: ["center", "center"] });

  const [reactSlots, setReactSlots] = useState<{
    active: 0 | 1;
    pair: [Reaction, Reaction];
    visible: boolean;
  }>({ active: 0, pair: ["blink", "blink"], visible: false });

  const setDirectionSmooth = useCallback((nextDir: Direction) => {
    setDirSlots((curr) => {
      if (curr.pair[curr.active] === nextDir) return curr;
      const nextActive: 0 | 1 = curr.active === 0 ? 1 : 0;
      const nextPair: [Direction, Direction] = [...curr.pair];
      nextPair[nextActive] = nextDir;
      return { active: nextActive, pair: nextPair };
    });
  }, []);

  const setReactionSmooth = useCallback((nextReaction: Reaction | null) => {
    setReactSlots((curr) => {
      if (nextReaction === null) {
        if (!curr.visible) return curr;
        return { ...curr, visible: false };
      }
      if (curr.visible && curr.pair[curr.active] === nextReaction) return curr;
      const nextActive: 0 | 1 = curr.active === 0 ? 1 : 0;
      const nextPair: [Reaction, Reaction] = [...curr.pair];
      nextPair[nextActive] = nextReaction;
      return { active: nextActive, pair: nextPair, visible: true };
    });
  }, []);

  // Preload both sheets up front
  useEffect(() => {
    const dImg = new Image();
    dImg.src = directions;
    const rImg = new Image();
    rImg.src = reactions;
  }, [directions, reactions]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let sector = -1;
    let pointer: { x: number; y: number } | null = null;

    const aim = () => {
      const button = buttonRef.current;
      if (!button || !pointer) return;

      const box = button.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) return;

      const dx = pointer.x - (box.left + box.width / 2);
      const dy = pointer.y - (box.top + box.height / 2);

      if (Math.hypot(dx, dy) < DEAD_ZONE) {
        sector = -1;
        setDirectionSmooth("center");
        return;
      }

      const angle = Math.atan2(dy, dx);
      if (sector !== -1 && Math.abs(wrap(angle - sector * SECTOR)) < SECTOR / 2 + HYSTERESIS) {
        return;
      }

      sector = (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length;
      setDirectionSmooth(CLOCKWISE[sector]);
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      aim();
    };

    const onPointerDown = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      aim();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", aim, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", aim);
    };
  }, [reducedMotion, setDirectionSmooth]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(window.clearTimeout);
    };
  }, []);

  const boop = () => {
    timersRef.current.forEach(window.clearTimeout);
    timersRef.current = [];

    const later = (ms: number, next: Reaction | null) => {
      timersRef.current.push(window.setTimeout(() => setReactionSmooth(next), ms));
    };

    const now = Date.now();
    const boops = boopsRef.current;
    boops.count = now - boops.at < DIZZY_WINDOW ? boops.count + 1 : 1;
    boops.at = now;

    if (boops.count >= DIZZY_AFTER) {
      boops.count = 0;
      setReactionSmooth("dizzy");
      later(DIZZY_END, null);
    } else {
      setReactionSmooth("blink");
      later(BOOP_PAYOFF, PAYOFFS[(boops.count - 1) % PAYOFFS.length]);
      later(BOOP_END, null);
    }

    if (reducedMotion) return;
    squashRef.current?.animate(SQUASH, { duration: SQUASH_MS, easing: "linear" });
  };

  const fadeStyle = reducedMotion ? undefined : `opacity ${CROSSFADE_MS}ms ease-out`;

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={boop}
      aria-label={`Boop the ${label}`}
      className={className}
      style={{
        position: "relative",
        display: "block",
        flexShrink: 0,
        width: size,
        height: size,
        padding: 0,
        border: 0,
        background: "transparent",
        appearance: "none",
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <span
        ref={squashRef}
        style={{
          position: "relative",
          display: "block",
          width: "100%",
          height: "100%",
          transformOrigin: "50% 78%",
        }}
      >
        <span
          style={{
            position: "absolute",
            inset: 0,
            opacity: reactSlots.visible ? 0 : 1,
            transition: fadeStyle,
          }}
        >
          {([0, 1] as const).map((slot) => (
            <span
              key={slot}
              style={{
                ...layerBase,
                backgroundImage: `url(${directions})`,
                ...cell(DIRECTIONS.indexOf(dirSlots.pair[slot])),
                opacity: dirSlots.active === slot ? 1 : 0,
                transition: fadeStyle,
              }}
            />
          ))}
        </span>

        <span
          style={{
            position: "absolute",
            inset: 0,
            opacity: reactSlots.visible ? 1 : 0,
            transition: fadeStyle,
          }}
        >
          {([0, 1] as const).map((slot) => (
            <span
              key={slot}
              style={{
                ...layerBase,
                backgroundImage: `url(${reactions})`,
                ...cell(REACTIONS.indexOf(reactSlots.pair[slot])),
                opacity: reactSlots.active === slot ? 1 : 0,
                transition: fadeStyle,
              }}
            />
          ))}
        </span>

        {isChristmasActive() ? (
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "48%",
              top: "14%",
              width: "44%",
              transform: "translateX(-50%) rotate(-14deg)",
              transformOrigin: "bottom center",
              pointerEvents: "none",
              zIndex: 4,
            }}
          >
            <SantaCap fluid droopLeft />
          </span>
        ) : null}
      </span>
    </button>
  );
}
