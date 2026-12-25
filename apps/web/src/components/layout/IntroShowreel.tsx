import { useCallback, useEffect, useRef, useState } from "react";

import { SantaCap } from "@/components/christmas/ChristmasAssets";
import { SnowfallCanvas } from "@/components/christmas/SnowfallCanvas";
import { TypeGardenEngine } from "@/components/layout/typeGardenEngine";
import { isChristmasActive } from "@/config/christmasTheme";

const INTRO_SEEN_KEY = "fsociety-garden-intro-seen";
const INTRO_TEXT = "Fsociety";
const INTRO_DURATION_MS = 2850;
const FADE_OUT_MS = 350;
const SENTINEL = String.fromCharCode(0x200b);

function shouldShowShowreel() {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }

  try {
    // Clear any localStorage suppression left behind by round-1 builds.
    window.localStorage.removeItem(INTRO_SEEN_KEY);
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== "1";
  } catch {
    return false;
  }
}

export function IntroShowreel() {
  const [visible, setVisible] = useState(shouldShowShowreel);
  const [closing, setClosing] = useState(false);
  const [interacted, setInteracted] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  const engineRef = useRef<TypeGardenEngine | null>(null);
  const interactedRef = useRef(false);
  const closingRef = useRef(false);
  const autoTimersRef = useRef<number[]>([]);
  const closeTimerRef = useRef<number | null>(null);
  const keyDownHandledRef = useRef(false);
  const composingRef = useRef(false);
  const inputValRef = useRef(SENTINEL);
  const pointerTypeRef = useRef("mouse");

  const startFadeOut = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);

    const finish = () => setVisible(false);
    const root = rootRef.current;
    if (root && root.getAnimations().length === 0) {
      window.setTimeout(finish, FADE_OUT_MS);
      return;
    }
    window.setTimeout(finish, FADE_OUT_MS);
  }, []);

  const cancelAutoSequence = useCallback(() => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      setInteracted(true);
    }
    while (autoTimersRef.current.length > 0) {
      const id = autoTimersRef.current.pop();
      if (id !== undefined) window.clearTimeout(id);
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!visible || !canvasRef.current || !rootRef.current) return;

    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // The intro still plays when storage is unavailable; it simply won't persist the dismissal.
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const canvas = canvasRef.current;
    const engine = new TypeGardenEngine(canvas);
    engineRef.current = engine;

    const inputEl = inputRef.current;
    if (inputEl) {
      inputValRef.current = SENTINEL;
      inputEl.value = SENTINEL;
    }

    const isTouch = Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    if (!isTouch && inputEl) {
      window.setTimeout(() => inputEl.focus({ preventScroll: true }), 40);
    }

    let rafId = 0;
    let pausedAt: number | null = null;
    let remainingMs = INTRO_DURATION_MS;
    let runStartedAt = performance.now();

    const updateProgress = (now: number) => {
      if (interactedRef.current || closingRef.current || !progressRef.current) return;
      const elapsed = now - runStartedAt;
      const ratio = Math.max(0, Math.min(1, (INTRO_DURATION_MS - remainingMs + elapsed) / INTRO_DURATION_MS));
      progressRef.current.style.transform = `scaleX(${ratio})`;
    };

    const scheduleExit = (ms: number) => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (interactedRef.current || closingRef.current) return;
      runStartedAt = performance.now();
      remainingMs = ms;
      closeTimerRef.current = window.setTimeout(() => {
        if (!interactedRef.current) startFadeOut();
      }, ms);
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      engine.step(now);
      updateProgress(now);
    };

    const startLoop = () => {
      if (rafId) return;
      engine.resetClock();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    startLoop();

    let startedTyping = false;
    const beginIntroTyping = () => {
      if (startedTyping || interactedRef.current) return;
      startedTyping = true;
      engine.resetFontCache();
      scheduleExit(INTRO_DURATION_MS);

      Array.from(INTRO_TEXT).forEach((ch, idx) => {
        const timer = window.setTimeout(() => {
          if (interactedRef.current || closingRef.current) return;
          engine.addChar(ch, performance.now());
        }, 60 + idx * 85);
        autoTimersRef.current.push(timer);
      });
    };

    const fontFallbackTimer = window.setTimeout(beginIntroTyping, 300);
    if (document.fonts && document.fonts.load) {
      document.fonts
        .load('700 100px "Playfair Display"')
        .then(() => {
          window.clearTimeout(fontFallbackTimer);
          beginIntroTyping();
        })
        .catch(() => {
          window.clearTimeout(fontFallbackTimer);
          beginIntroTyping();
        });
    } else {
      window.clearTimeout(fontFallbackTimer);
      beginIntroTyping();
    }

    const onResize = () => engine.resize();
    const onPointerDown = (e: PointerEvent) => {
      pointerTypeRef.current = e.pointerType || "mouse";
    };
    const onPointerMove = (e: PointerEvent) => {
      engine.setPointer(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") engine.setPointer(null, null);
    };
    const onPointerLeave = () => {
      engine.setPointer(null, null);
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
        if (closeTimerRef.current !== null && !interactedRef.current) {
          pausedAt = performance.now();
          remainingMs = Math.max(0, remainingMs - (pausedAt - runStartedAt));
          window.clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      } else {
        startLoop();
        if (pausedAt !== null && !interactedRef.current && !closingRef.current) {
          pausedAt = null;
          scheduleExit(remainingMs);
        }
      }
    };

    const markKeyDown = () => {
      keyDownHandledRef.current = true;
      window.setTimeout(() => {
        keyDownHandledRef.current = false;
      }, 0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (closingRef.current) return;
      if (e.key === "Escape") {
        e.preventDefault();
        startFadeOut();
        return;
      }
      if (e.key === "Tab") {
        if (document.activeElement !== skipRef.current) {
          e.preventDefault();
          skipRef.current?.focus();
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLButtonElement && (e.key === "Enter" || e.key === " ")) return;

      if (e.key === "Backspace") {
        e.preventDefault();
        cancelAutoSequence();
        markKeyDown();
        engine.witherLast(performance.now());
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        cancelAutoSequence();
        markKeyDown();
        engine.clear(performance.now());
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        cancelAutoSequence();
        markKeyDown();
        engine.addChar(e.key, performance.now());
      }
    };

    const applyInputDiff = (el: HTMLInputElement) => {
      if (keyDownHandledRef.current) {
        inputValRef.current = composingRef.current ? el.value : SENTINEL;
        if (!composingRef.current) el.value = SENTINEL;
        return;
      }
      const oldVal = inputValRef.current ?? SENTINEL;
      const curVal = el.value;
      let p = 0;
      while (p < oldVal.length && p < curVal.length && oldVal[p] === curVal[p]) p++;
      let dels = oldVal.length - p;
      if (p === 0 && oldVal[0] === SENTINEL && oldVal.length > 1) dels -= 1;

      const now = performance.now();
      if (dels > 0 || curVal.slice(p).replace(SENTINEL, "").length > 0) {
        cancelAutoSequence();
      }
      for (let i = 0; i < dels; i++) engine.witherLast(now);
      for (const ch of curVal.slice(p)) {
        if (ch === SENTINEL) continue;
        if (ch.charCodeAt(0) === 10) engine.clear(now);
        else engine.addChar(ch, now);
      }
      if (composingRef.current) {
        inputValRef.current = curVal;
      } else {
        el.value = SENTINEL;
        inputValRef.current = SENTINEL;
      }
    };

    const onInput = () => {
      if (inputEl) applyInputDiff(inputEl);
    };
    const onCompositionStart = () => {
      composingRef.current = true;
    };
    const onCompositionEnd = () => {
      composingRef.current = false;
      window.setTimeout(() => {
        if (inputEl && !composingRef.current) applyInputDiff(inputEl);
      }, 0);
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    document.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("keydown", onKeyDown);
    if (inputEl) {
      inputEl.addEventListener("input", onInput);
      inputEl.addEventListener("compositionstart", onCompositionStart);
      inputEl.addEventListener("compositionend", onCompositionEnd);
    }

    return () => {
      stopLoop();
      window.clearTimeout(fontFallbackTimer);
      while (autoTimersRef.current.length > 0) {
        const id = autoTimersRef.current.pop();
        if (id !== undefined) window.clearTimeout(id);
      }
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      document.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("keydown", onKeyDown);
      if (inputEl) {
        inputEl.removeEventListener("input", onInput);
        inputEl.removeEventListener("compositionstart", onCompositionStart);
        inputEl.removeEventListener("compositionend", onCompositionEnd);
      }
      document.body.style.overflow = previousOverflow;
    };
  }, [cancelAutoSequence, startFadeOut, visible]);

  if (!visible) return null;

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLElement && e.target.closest("button")) return;
    const isTouch = e.pointerType && e.pointerType !== "mouse";
    if (!isTouch) {
      inputRef.current?.focus({ preventScroll: true });
    } else if (e.target === canvasRef.current && e.cancelable) {
      e.preventDefault();
    }
    if (e.target === canvasRef.current) {
      engineRef.current?.spawnFly(e.clientX, e.clientY);
    }
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (pointerTypeRef.current !== "mouse" && e.target === canvasRef.current) {
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  return (
    <div
      ref={rootRef}
      className={`tg-intro-overlay${closing ? " is-closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="FSOCIETY loading intro"
      onPointerDown={handleStagePointerDown}
      onClick={handleStageClick}
    >
      <canvas ref={canvasRef} className="tg-intro-canvas" />
      {isChristmasActive() ? (
        <SnowfallCanvas className="pointer-events-none absolute inset-0 z-[2]" />
      ) : null}
      <input
        ref={inputRef}
        className="tg-intro-input"
        aria-label="Type to grow a garden"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />

      <header className="tg-intro-header">
        <div className="tg-intro-brand">
          <img className="tg-intro-mark" src="/favicon.svg" alt="" />
          <span className="tg-intro-wordmark relative inline-block">
            {isChristmasActive() ? (
              <SantaCap size={18} className="absolute -left-2 -top-2.5 -rotate-12" />
            ) : null}
            FSOCIETY
          </span>
        </div>

        <button
          ref={skipRef}
          type="button"
          className="tg-intro-skip"
          onClick={startFadeOut}
        >
          {interacted ? "Enter site" : "Skip intro"} <span aria-hidden="true">↗</span>
        </button>
      </header>

      <footer className="tg-intro-footer">
        <div className="tg-intro-hints">
          <span className="tg-intro-fine">type to grow</span>
          <span className="tg-intro-coarse">tap to type</span>
          <span>space cuts</span>
          <span className="tg-intro-fine">backspace withers</span>
          <span className="tg-intro-coarse">⌫ withers</span>
          <span className="tg-intro-fine">enter clears</span>
          <span className="tg-intro-coarse">return clears</span>
        </div>

        {!interacted ? (
          <div className="tg-intro-progress" aria-hidden="true">
            <span ref={progressRef} className="tg-intro-progress-fill" />
          </div>
        ) : null}
      </footer>
    </div>
  );
}
