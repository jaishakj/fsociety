import { Reorder, useDragControls } from "motion/react";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import type { ReactNode } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

type Identifiable = { id: string };

function SortableRow<T extends Identifiable>({
  item,
  itemLabel,
  renderItem,
  onMove,
  canMoveUp,
  canMoveDown,
}: {
  item: T;
  itemLabel: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onMove: (direction: -1 | 1) => void;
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
      whileDrag={reduceMotion ? undefined : { scale: 1.015, zIndex: 2 }}
      className="relative list-none rounded-2xl border border-white/10 bg-[var(--color-panel)] outline-none transition-colors focus-within:border-[var(--color-signal)]/50"
    >
      <div className="flex items-center gap-3 p-3">
        <button
          type="button"
          data-cursor
          aria-label={`Reorder ${label}. Use arrow up and arrow down keys to move.`}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse" && event.button !== 0) return;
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
 * Pointer-drag sortable list with layout-aware movement and keyboard
 * alternatives. The array identity is preserved: `onReorder` receives the same
 * item objects in their new order.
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

  const move = (item: T, direction: -1 | 1) => {
    const index = items.findIndex((candidate) => candidate.id === item.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onReorder(next);
  };

  return (
    <Reorder.Group
      as="ul"
      axis="y"
      values={items}
      onReorder={onReorder}
      aria-label={label}
      layoutScroll={!reduceMotion}
      className={cn("space-y-2", className)}
    >
      {items.map((item, index) => (
        <SortableRow
          key={item.id}
          item={item}
          itemLabel={itemLabel}
          renderItem={renderItem}
          onMove={(direction) => move(item, direction)}
          canMoveUp={index > 0}
          canMoveDown={index < items.length - 1}
        />
      ))}
    </Reorder.Group>
  );
}
