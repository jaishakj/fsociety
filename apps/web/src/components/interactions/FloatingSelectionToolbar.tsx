import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Highlighter } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";

import { enterTransition } from "@/animations/presets";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useSelectionToolbar } from "@/hooks/useSelectionToolbar";

type HighlightRegistry = { set: (name: string, highlight: unknown) => void };

function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}

/**
 * Contextual text-selection toolbar. Rendered in a portal so the page
 * transition's transform cannot capture its fixed positioning, and clamped to
 * the viewport near the selection.
 */
export function FloatingSelectionToolbar({
  containerRef,
}: {
  containerRef?: RefObject<HTMLElement | null>;
}) {
  const { selection } = useSelectionToolbar(containerRef);
  const reduceMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [highlighted, setHighlighted] = useState(false);

  const highlightRegistry = (
    globalThis.CSS as unknown as { highlights?: HighlightRegistry } | undefined
  )?.highlights;
  const HighlightCtor = (
    globalThis as unknown as { Highlight?: new (...ranges: Range[]) => unknown }
  ).Highlight;
  const canHighlight = Boolean(highlightRegistry && HighlightCtor);

  useEffect(() => {
    setCopied(false);
    setHighlighted(false);
  }, [selection?.text]);

  if (typeof document === "undefined") return null;

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const halfMargin = Math.min(116, Math.max(84, viewportWidth / 2 - 12));
  const above = selection ? selection.rect.top > 68 : true;
  const left = selection
    ? Math.min(viewportWidth - halfMargin, Math.max(halfMargin, selection.rect.left + selection.rect.width / 2))
    : 0;
  const rawTop = selection ? (above ? selection.rect.top - 10 : selection.rect.bottom + 10) : 0;
  const top = selection
    ? above
      ? Math.max(56, Math.min(viewportHeight - 16, rawTop))
      : Math.max(12, Math.min(viewportHeight - 56, rawTop))
    : 0;

  const toolbar = (
    <AnimatePresence>
      {selection ? (
        <div
          style={{
            position: "fixed",
            left,
            top,
            transform: `translate(-50%, ${above ? "-100%" : "0"})`,
            zIndex: 80,
          }}
        >
          <motion.div
            role="toolbar"
            aria-label="Selected text actions"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: above ? 6 : -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: above ? 4 : -4, scale: 0.97 }}
            transition={reduceMotion ? { duration: 0.12 } : enterTransition}
            onPointerDown={(event) => event.preventDefault()}
            className="flex items-center gap-1 rounded-full border border-white/10 bg-[var(--color-panel)] p-1 text-xs text-[var(--color-paper)] shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur"
          >
            <button
              type="button"
              data-cursor
              onClick={() => {
                void copyText(selection.text).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                });
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 transition-colors hover:bg-white/5"
            >
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </button>
            {canHighlight ? (
              <button
                type="button"
                data-cursor
                onClick={() => {
                  highlightRegistry?.set(
                    "fsociety-selection",
                    new HighlightCtor!(selection.range),
                  );
                  setHighlighted(true);
                  window.setTimeout(() => setHighlighted(false), 1600);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 transition-colors hover:bg-white/5"
              >
                {highlighted ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <Highlighter size={14} aria-hidden="true" />
                )}
                {highlighted ? "Marked" : "Highlight"}
              </button>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );

  return createPortal(toolbar, document.body);
}
