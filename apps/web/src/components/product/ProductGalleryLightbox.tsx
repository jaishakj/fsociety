import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useState } from "react";

import { enterTransition } from "@/animations/presets";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { ProductImage } from "@/types/product";

interface ProductGalleryLightboxProps {
  open: boolean;
  images: ProductImage[];
  productName: string;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export function ProductGalleryLightbox({
  open,
  images,
  productName,
  selectedIndex,
  onSelectIndex,
  onClose,
}: ProductGalleryLightboxProps) {
  const reduceMotion = useReducedMotion();
  const dialogRef = useDialogFocusRestore<HTMLElement>(open);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open || images.length <= 1) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onSelectIndex((selectedIndex - 1 + images.length) % images.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onSelectIndex((selectedIndex + 1) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [images.length, onSelectIndex, open, selectedIndex]);

  const active = images[selectedIndex] ?? images[0];
  if (!active) return null;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="lightbox-backdrop"
          className="fixed inset-0 z-[1150] bg-black/88 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0.12 } : undefined}
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}
      {open ? (
        <motion.section
          key="lightbox-dialog"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} gallery`}
          onKeyDown={(event) => handleDialogKeyDown(event, onClose)}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
          transition={reduceMotion ? { duration: 0.12 } : enterTransition}
          className="fixed inset-3 z-[1151] flex flex-col items-center justify-between rounded-3xl border border-white/10 bg-[var(--color-void)]/95 p-4 sm:inset-6 sm:p-6"
        >
          <div className="flex w-full items-center justify-between gap-4">
            <span className="font-mono text-xs text-[var(--color-steel)]">
              {selectedIndex + 1} / {images.length} · {productName}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-cursor
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? "Reset zoom" : "Zoom in"}
                className="flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-[var(--color-paper)] transition-colors hover:bg-white/5"
              >
                {zoomed ? <ZoomOut size={14} aria-hidden="true" /> : <ZoomIn size={14} aria-hidden="true" />}
                <span>{zoomed ? "1x" : "Zoom"}</span>
              </button>
              <button
                type="button"
                data-cursor
                onClick={onClose}
                aria-label="Close gallery"
                className="flex min-h-10 min-w-10 items-center justify-center rounded-full border border-white/15 text-[var(--color-paper)] transition-colors hover:bg-white/5"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="relative my-3 flex min-h-0 w-full flex-1 items-center justify-center overflow-auto">
            {images.length > 1 ? (
              <button
                type="button"
                data-cursor
                aria-label="Previous image"
                onClick={() => onSelectIndex((selectedIndex - 1 + images.length) % images.length)}
                className="absolute left-2 z-10 flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 bg-[var(--color-panel)]/85 text-[var(--color-paper)] hover:bg-white/10"
              >
                <ChevronLeft size={18} />
              </button>
            ) : null}

            <img
              src={active.url}
              alt={active.alt ?? productName}
              onClick={() => setZoomed((z) => !z)}
              className={`max-h-full max-w-full cursor-zoom-in rounded-2xl object-contain transition-transform duration-300 ${
                zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
              }`}
            />

            {images.length > 1 ? (
              <button
                type="button"
                data-cursor
                aria-label="Next image"
                onClick={() => onSelectIndex((selectedIndex + 1) % images.length)}
                className="absolute right-2 z-10 flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 bg-[var(--color-panel)]/85 text-[var(--color-paper)] hover:bg-white/10"
              >
                <ChevronRight size={18} />
              </button>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
              {images.map((image, idx) => (
                <button
                  key={image.id}
                  type="button"
                  data-cursor
                  onClick={() => onSelectIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-14 w-11 shrink-0 overflow-hidden rounded-lg border-2 ${
                    idx === selectedIndex ? "border-[var(--color-signal)]" : "border-white/10 opacity-60"
                  }`}
                >
                  <img src={image.url} alt="" width={44} height={56} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </motion.section>
      ) : null}
    </AnimatePresence>
  );
}
