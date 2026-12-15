import { AnimatePresence, motion } from "motion/react";
import { Ruler, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { enterTransition } from "@/animations/presets";
import { BodyAnatomyDrawing } from "@/components/product/BodyAnatomyDrawing";
import { Button } from "@/components/ui/Button";
import { handleDialogKeyDown, useDialogFocusRestore } from "@/components/ui/dialogKeyboard";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { ProductSize } from "@/lib/productSizing";
import {
  buildProductSizeProfile,
  cmToInches,
  formatMeasurement,
  recommendSizeForMeasurements,
  type AnatomyZoneId,
  type UserBodyMeasurements,
} from "@/lib/sizeChartData";
import { usePreferencesStore } from "@/stores/preferencesStore";
import type { Product } from "@/types/product";

interface SizeChartModalProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  selectedSize: ProductSize | null;
  onApplySize?: (size: ProductSize) => void;
}

export function SizeChartModal({
  open,
  onClose,
  product,
  selectedSize,
  onApplySize,
}: SizeChartModalProps) {
  const reduceMotion = useReducedMotion();
  const dialogRef = useDialogFocusRestore<HTMLElement>(open);
  const unit = usePreferencesStore((state) => state.measurementUnit);
  const setUnit = usePreferencesStore((state) => state.setMeasurementUnit);
  const savedMeasurements = usePreferencesStore((state) => state.measurements);
  const updateMeasurements = usePreferencesStore((state) => state.updateMeasurements);

  const profile = useMemo(() => buildProductSizeProfile(product), [product]);
  const [activeZone, setActiveZone] = useState<AnatomyZoneId | null>(null);
  const [inspectIndex, setInspectIndex] = useState(0);
  const [localInputs, setLocalInputs] = useState<UserBodyMeasurements>(savedMeasurements);

  useEffect(() => {
    setLocalInputs(savedMeasurements);
  }, [savedMeasurements, open]);

  useEffect(() => {
    if (!selectedSize) {
      setInspectIndex(0);
      return;
    }
    const idx = profile.rows.findIndex((row) => row.size === selectedSize);
    if (idx >= 0) setInspectIndex(idx);
  }, [profile.rows, selectedSize, open]);

  const activeRow = profile.rows[inspectIndex] ?? profile.rows[0];
  const recommendation = useMemo(
    () => recommendSizeForMeasurements(profile, localInputs),
    [localInputs, profile],
  );

  const handleMeasureChange = (key: keyof UserBodyMeasurements, raw: string) => {
    const num = Number(raw);
    const parsed = raw.trim() === "" || !Number.isFinite(num) || num <= 0
      ? undefined
      : unit === "in"
        ? Math.round(num * 2.54 * 10) / 10
        : num;
    const next = { ...localInputs, [key]: parsed };
    setLocalInputs(next);
    updateMeasurements({ [key]: parsed });
  };

  const displayInputValue = (cmVal?: number) => {
    if (cmVal == null) return "";
    return unit === "in" ? String(cmToInches(cmVal)) : String(cmVal);
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="size-chart-backdrop"
          className="fixed inset-0 z-[1100] bg-black/75 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0.12 } : undefined}
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}
      {open ? (
        <motion.div
          key="size-chart-shell"
          className="fixed inset-0 z-[1101] flex items-center justify-center overflow-y-auto p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={reduceMotion ? { duration: 0.12 } : undefined}
        >
          <motion.section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-chart-title"
            onKeyDown={(event) => handleDialogKeyDown(event, onClose)}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={reduceMotion ? { duration: 0.12 } : enterTransition}
            className="my-auto w-full max-w-4xl rounded-3xl border border-white/10 bg-[var(--color-panel)] p-5 shadow-2xl sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
                  SIZE &amp; FIT BLUEPRINT
                </p>
                <h2 id="size-chart-title" className="mt-1 font-display text-2xl text-[var(--color-paper)] sm:text-3xl">
                  {product.name}
                </h2>
                <p className="mt-1 text-xs text-[var(--color-steel)]">
                  {profile.silhouetteLabel} · {profile.fitType}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div role="group" aria-label="Measurement unit" className="inline-flex rounded-full border border-white/10 bg-[var(--color-void)] p-1">
                  {(["cm", "in"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      data-cursor
                      aria-pressed={unit === u}
                      onClick={() => setUnit(u)}
                      className={`rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                        unit === u
                          ? "bg-[var(--color-signal)] text-[var(--color-void)]"
                          : "text-[var(--color-steel)] hover:text-[var(--color-paper)]"
                      }`}
                    >
                      {u.toUpperCase()}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  data-cursor
                  onClick={onClose}
                  aria-label="Close size chart"
                  className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 text-[var(--color-steel)] transition-colors hover:bg-white/5 hover:text-[var(--color-paper)]"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-[300px_1fr]">
              <BodyAnatomyDrawing
                profile={profile}
                selectedRow={activeRow}
                activeZone={activeZone}
                unit={unit}
                onHoverZone={setActiveZone}
              />

              <div className="min-w-0 space-y-5">
                {/* Product Fit Spec Pills */}
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] p-3">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-steel)]">Fit type</span>
                    <span className="mt-1 block text-xs text-[var(--color-paper)]">{profile.fitType}</span>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] p-3">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-steel)]">Fabric stretch</span>
                    <span className="mt-1 block text-xs text-[var(--color-paper)]">{profile.fabricStretch}</span>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] p-3">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-steel)]">Reference</span>
                    <span className="mt-1 block text-xs text-[var(--color-paper)]">{profile.modelReference}</span>
                  </div>
                </div>

                {/* Interactive Garment Measurement Table */}
                <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[var(--color-void)]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-[var(--color-steel)]">
                      <tr>
                        <th className="px-3 py-2.5 font-mono uppercase">Size</th>
                        {profile.columns.map((col) => (
                          <th
                            key={col.zone}
                            onMouseEnter={() => setActiveZone(col.zone)}
                            onMouseLeave={() => setActiveZone(null)}
                            className={`cursor-pointer px-3 py-2.5 font-mono uppercase transition-colors ${
                              activeZone === col.zone ? "text-[var(--color-signal)]" : ""
                            }`}
                            title={col.helper}
                          >
                            {col.label}
                          </th>
                        ))}
                        <th className="px-3 py-2.5 font-mono uppercase">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {profile.rows.map((row, idx) => {
                        const isInspected = idx === inspectIndex;
                        const isRec = recommendation?.size === row.size;
                        return (
                          <tr
                            key={row.size}
                            onClick={() => setInspectIndex(idx)}
                            className={`cursor-pointer transition-colors ${
                              isInspected
                                ? "bg-[var(--color-signal)]/10 text-[var(--color-paper)]"
                                : "text-[var(--color-steel)] hover:bg-white/[0.03]"
                            }`}
                          >
                            <td className="px-3 py-2.5 font-mono font-semibold text-[var(--color-paper)]">
                              <span>{row.size}</span>
                              {isRec ? (
                                <span className="ml-1.5 rounded-full bg-[var(--color-signal)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--color-void)]">
                                  FIT
                                </span>
                              ) : null}
                            </td>
                            {profile.columns.map((col) => (
                              <td
                                key={col.zone}
                                onMouseEnter={() => setActiveZone(col.zone)}
                                onMouseLeave={() => setActiveZone(null)}
                                className="px-3 py-2.5 font-mono"
                              >
                                {formatMeasurement(
                                  row.values[col.zone],
                                  unit,
                                  profile.isLengthInMeters && (col.zone === "drape" || col.zone === "blouse"),
                                )}
                              </td>
                            ))}
                            <td className="px-3 py-2.5">
                              <span
                                className={
                                  row.stockHint === "Out of stock"
                                    ? "text-[var(--color-steel)]"
                                    : row.stockHint === "Low stock"
                                      ? "text-[var(--color-signal)]"
                                      : "text-[var(--color-paper)]"
                                }
                              >
                                {row.stockHint}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Live Body Measurement Recommender */}
                {profile.kind !== "saree" ? (
                  <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-paper)]">
                      <Ruler size={14} className="text-[var(--color-signal)]" aria-hidden="true" />
                      <span>Find your size ({unit})</span>
                    </div>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                      {profile.kind === "footwear" ? (
                        <label className="grid gap-1 text-[11px] text-[var(--color-steel)]">
                          Foot length ({unit})
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            placeholder={unit === "cm" ? "24.6" : "9.7"}
                            value={displayInputValue(localInputs.footCm)}
                            onChange={(e) => handleMeasureChange("footCm", e.target.value)}
                            className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-panel)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                          />
                        </label>
                      ) : (
                        <>
                          {profile.kind !== "skirts" ? (
                            <label className="grid gap-1 text-[11px] text-[var(--color-steel)]">
                              {profile.kind === "tshirt" ? "Chest" : "Bust"} ({unit})
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                placeholder={unit === "cm" ? "88" : "34.5"}
                                value={displayInputValue(localInputs.bustCm)}
                                onChange={(e) => handleMeasureChange("bustCm", e.target.value)}
                                className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-panel)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                              />
                            </label>
                          ) : null}
                          {profile.kind !== "tshirt" ? (
                            <label className="grid gap-1 text-[11px] text-[var(--color-steel)]">
                              Waist ({unit})
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                placeholder={unit === "cm" ? "70" : "27.5"}
                                value={displayInputValue(localInputs.waistCm)}
                                onChange={(e) => handleMeasureChange("waistCm", e.target.value)}
                                className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-panel)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                              />
                            </label>
                          ) : null}
                          {profile.kind !== "tshirt" && profile.kind !== "tops" ? (
                            <label className="grid gap-1 text-[11px] text-[var(--color-steel)]">
                              Hip ({unit})
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                placeholder={unit === "cm" ? "96" : "37.8"}
                                value={displayInputValue(localInputs.hipCm)}
                                onChange={(e) => handleMeasureChange("hipCm", e.target.value)}
                                className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-panel)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                              />
                            </label>
                          ) : null}
                        </>
                      )}
                    </div>

                    {recommendation ? (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-signal)]/30 bg-[var(--color-signal)]/10 px-3 py-2.5">
                        <div className="flex items-center gap-2 text-xs text-[var(--color-paper)]">
                          <Sparkles size={14} className="shrink-0 text-[var(--color-signal)]" aria-hidden="true" />
                          <span>
                            Recommended: <strong className="font-mono">{recommendation.size}</strong> —{" "}
                            <span className="text-[var(--color-steel)]">{recommendation.note}</span>
                          </span>
                        </div>
                        {onApplySize && recommendation.size !== "Free Size" ? (
                          <Button
                            type="button"
                            className="!min-h-9 !px-4 !py-1.5 text-xs"
                            onClick={() => {
                              onApplySize(recommendation.size as ProductSize);
                              onClose();
                            }}
                          >
                            Apply size {recommendation.size}
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <p className="text-xs leading-relaxed text-[var(--color-steel)]">{profile.sizeNote}</p>
              </div>
            </div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
