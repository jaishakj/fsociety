import { Reorder, useDragControls } from "motion/react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

type Identifiable = { id: string };

function SortableRow<T extends Identifiable>({
  item,
  itemLabel,
  renderItem,
  onMove,
  onDragBegin,
  onDragFinish,
  isDragging,
  canMoveUp,
  canMoveDown,
}: {
  item: T;
  itemLabel: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onMove: (direction: -1 | 1) => void;
  onDragBegin: (itemId: string) => void;
  onDragFinish: () => void;
  isDragging: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const controls = useDragControls();
  const reduceMotion = useReducedMotion();
  const label = itemLabel(item);

  return (
    <Reorder.Item
      as="li"
      value={item}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => onDragBegin(item.id)}
      onDragEnd={onDragFinish}
      whileDrag={reduceMotion ? undefined : { scale: 1.015, zIndex: 2 }}
      className={cn(
        "relative list-none rounded-2xl border bg-[var(--color-panel)] outline-none transition-colors focus-within:border-[var(--color-signal)]/50",
        isDragging
          ? "border-[var(--color-signal)] shadow-[0_14px_34px_rgba(0,0,0,0.42)] ring-1 ring-[var(--color-signal)]/35"
          : "border-white/10",
      )}
    >
      <div className="flex items-center gap-3 p-3">
        <button
          type="button"
          data-cursor
          aria-label={`Reorder ${label}. Drag handle or use arrow up and arrow down keys to move.`}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            onDragBegin(item.id);
            controls.start(event);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp") {
              event.preventDefault();
              onMove(-1);
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              onMove(1);
            }
          }}
          className="flex min-h-12 w-9 shrink-0 touch-none items-center justify-center rounded-lg text-[var(--color-steel)] transition-colors hover:bg-white/5 hover:text-[var(--color-paper)] focus-visible:bg-white/5"
        >
          <GripVertical size={16} aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">{renderItem(item)}</div>
        <div className="flex shrink-0 flex-col">
          <button
            type="button"
            disabled={!canMoveUp}
            aria-label={`Move ${label} up`}
            onClick={() => onMove(-1)}
            className="grid min-h-7 w-7 place-items-center rounded text-[var(--color-steel)] hover:bg-white/5 disabled:opacity-25"
          >
            <ChevronUp size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canMoveDown}
            aria-label={`Move ${label} down`}
            onClick={() => onMove(1)}
            className="grid min-h-7 w-7 place-items-center rounded text-[var(--color-steel)] hover:bg-white/5 disabled:opacity-25"
          >
            <ChevronDown size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </Reorder.Item>
  );
}

/**
 * Pointer-drag sortable list with layout-aware movement, active drop highlight,
 * Escape-to-cancel restoration, and keyboard alternatives. The array identity
 * is preserved: `onReorder` receives the same item objects in their new order.
 */
export function SortableList<T extends Identifiable>({
  items,
  onReorder,
  renderItem,
  itemLabel = (item) => item.id,
  label = "Sortable list",
  className,
}: {
  items: T[];
  onReorder: (items: T[]) => void;
  renderItem: (item: T) => ReactNode;
  itemLabel?: (item: T) => string;
  label?: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const dragSnapshotRef = useRef<T[] | null>(null);
  const itemsRef = useRef(items);
  const onReorderRef = useRef(onReorder);
  itemsRef.current = items;
  onReorderRef.current = onReorder;

  useEffect(() => {
    if (!draggingId) return;
    const cancelDrag = () => {
      if (dragSnapshotRef.current) {
        onReorderRef.current(dragSnapshotRef.current);
        setAnnouncement("Reorder cancelled.");
      }
      dragSnapshotRef.current = null;
      setDraggingId(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelDrag();
      }
    };
    const onWindowPointerUp = () => {
      dragSnapshotRef.current = null;
      setDraggingId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
    };
  }, [draggingId]);

  const move = (item: T, direction: -1 | 1) => {
    const index = items.findIndex((candidate) => candidate.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onReorder(next);
    setAnnouncement(`Moved ${itemLabel(item)} to position ${target + 1} of ${items.length}.`);
  };

  return (
    <div className={className}>
      <Reorder.Group
        as="ul"
        axis="y"
        values={items}
        onReorder={onReorder}
        aria-label={label}
        layoutScroll={!reduceMotion}
        className="space-y-2"
      >
        {items.map((item, index) => (
          <SortableRow
            key={item.id}
            item={item}
            itemLabel={itemLabel}
            renderItem={renderItem}
            isDragging={draggingId === item.id}
            onDragBegin={(id) => {
              if (!dragSnapshotRef.current) dragSnapshotRef.current = [...itemsRef.current];
              setDraggingId(id);
            }}
            onDragFinish={() => {
              dragSnapshotRef.current = null;
              setDraggingId(null);
            }}
            onMove={(direction) => move(item, direction)}
            canMoveUp={index > 0}
            canMoveDown={index < items.length - 1}
          />
        ))}
      </Reorder.Group>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
