import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, FolderPlus, Heart, Scale, Share2, ShoppingBag, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { enterTransition } from "@/animations/presets";
import { UndoToast } from "@/components/feedback/UndoToast";
import { AnimatedTabList } from "@/components/interactions/AnimatedTabs";
import { SwipeActionRow } from "@/components/interactions/SwipeActionRow";
import { HeartActionIcon } from "@/components/shared/MorphIcons";
import { AmbientGlow } from "@/components/ui/AmbientGlow";
import { Button } from "@/components/ui/Button";
import { StateMessage } from "@/components/ui/StateMessage";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useProducts } from "@/hooks/useProducts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatINR } from "@/lib/pricing";
import { buildProductSizeProfile } from "@/lib/sizeChartData";
import { toCleanSlug } from "@/lib/slugs";
import { useCartStore } from "@/stores/cartStore";
import { useWishlistStore, type WishlistItem } from "@/stores/wishlistStore";

type PendingRemoval = { item: WishlistItem; index: number };

export default function WishlistPage() {
  usePageMeta("Wishlist | FSOCIETY", "Manage your saved items, collections, and price watch thresholds.", "/wishlist");

  const [searchParams, setSearchParams] = useSearchParams();
  const items = useWishlistStore((state) => state.items);
  const folders = useWishlistStore((state) => state.folders);
  const remove = useWishlistStore((state) => state.remove);
  const restore = useWishlistStore((state) => state.restore);
  const setFolder = useWishlistStore((state) => state.setFolder);
  const addFolder = useWishlistStore((state) => state.addFolder);
  const setPriceWatch = useWishlistStore((state) => state.setPriceWatch);
  const importItems = useWishlistStore((state) => state.importItems);
  const addToCart = useCartStore((state) => state.addItem);
  const reduceMotion = useReducedMotion();

  const { data: liveCatalog } = useProducts({ page: 1, page_size: 100, sort: "newest" });
  const liveById = useMemo(() => {
    const map = new Map<string, NonNullable<typeof liveCatalog>["items"][number]>();
    for (const p of liveCatalog?.items ?? []) map.set(p.id, p);
    return map;
  }, [liveCatalog]);

  const [activeFolder, setActiveFolder] = useState("all");
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [shareToast, setShareToast] = useState("");
  const [pending, setPending] = useState<PendingRemoval | null>(null);

  // Import shared wishlist slugs if visiting `?share=slug1,slug2`.
  useEffect(() => {
    const shareParam = searchParams.get("share");
    if (!shareParam || !liveCatalog?.items?.length) return;
    const slugs = new Set(shareParam.split(",").map((s) => decodeURIComponent(s).trim()).filter(Boolean));
    const matches = liveCatalog.items.filter((p) => slugs.has(p.slug));
    if (matches.length > 0) {
      const added = importItems(matches, "Shared");
      if (added > 0) setShareToast(`Added ${added} item${added === 1 ? "" : "s"} from shared wishlist.`);
      searchParams.delete("share");
      setSearchParams(searchParams, { replace: true });
    }
  }, [importItems, liveCatalog?.items, searchParams, setSearchParams]);

  const addItemToBag = useCallback(
    (item: WishlistItem) => {
      addToCart({
        id: item.id,
        slug: item.slug,
        name: item.name,
        price: item.price,
        currency: item.currency,
        images: item.image
          ? [{ id: item.id, url: item.image, alt: null, position: 0 }]
          : [],
        category: { slug: item.categorySlug ?? "unknown", name: item.categoryName ?? "" },
      });
    },
    [addToCart],
  );

  const removeWithUndo = useCallback(
    (item: WishlistItem, index: number) => {
      remove(item.id);
      setCompareIds((curr) => curr.filter((id) => id !== item.id));
      setPending({ item, index });
    },
    [remove],
  );

  const undo = useCallback(() => {
    if (!pending) return;
    restore(pending.item, pending.index);
    setPending(null);
  }, [pending, restore]);

  const dismissUndo = useCallback(() => setPending(null), []);

  const filteredItems = useMemo(() => {
    if (activeFolder === "all") return items;
    return items.filter((item) => (item.folder ?? "Saved") === activeFolder);
  }, [activeFolder, items]);

  const folderTabs = useMemo(
    () => [
      { id: "all", label: `All (${items.length})` },
      ...folders.map((folder) => ({
        id: folder,
        label: `${folder} (${items.filter((i) => (i.folder ?? "Saved") === folder).length})`,
      })),
    ],
    [folders, items],
  );

  const comparedItems = useMemo(
    () => items.filter((i) => compareIds.includes(i.id)),
    [compareIds, items],
  );

  const shareWishlist = async () => {
    if (filteredItems.length === 0) return;
    const encoded = filteredItems.map((i) => encodeURIComponent(i.slug)).join(",");
    const url = `${window.location.origin}/wishlist?share=${encoded}`;
    try {
      await navigator.clipboard?.writeText(url);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked.
    }
  };

  return (
    <div className="relative py-10 pb-24">
      <AmbientGlow />

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-[var(--color-paper)]">Wishlist</h1>
          <p className="mt-1 text-xs text-[var(--color-steel)]">
            Organize saved looks into collections, set price-watch alerts, or compare side by side.
          </p>
        </div>

        {items.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {compareIds.length >= 2 ? (
              <Button
                type="button"
                variant="outline"
                className="!min-h-10 !px-4 !py-2 text-xs"
                onClick={() => setCompareOpen((v) => !v)}
              >
                <Scale size={14} className="mr-1.5" aria-hidden="true" />
                {compareOpen ? "Hide compare" : `Compare (${compareIds.length})`}
              </Button>
            ) : null}
            <button
              type="button"
              data-cursor
              onClick={() => void shareWishlist()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-xs text-[var(--color-paper)] transition-colors hover:bg-white/5"
            >
              {copiedShare ? <Check size={14} className="text-[var(--color-signal)]" /> : <Share2 size={14} />}
              <span>{copiedShare ? "Share link copied" : "Share list"}</span>
            </button>
          </div>
        ) : null}
      </div>

      {shareToast ? (
        <div role="status" className="relative z-10 mt-4 rounded-2xl border border-[var(--color-signal)]/30 bg-[var(--color-signal)]/10 px-4 py-2.5 text-xs text-[var(--color-paper)]">
          {shareToast}
        </div>
      ) : null}

      {/* Folders / Collections Bar */}
      {items.length > 0 ? (
        <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2">
          <div className="mobile-filter-scroll max-w-full overflow-x-auto pb-1">
            <AnimatedTabList
              ariaLabel="Wishlist collections"
              layoutId="wishlist-folder-tabs"
              value={activeFolder}
              tabs={folderTabs}
              onChange={setActiveFolder}
            />
          </div>

          {showNewFolder ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addFolder(newFolderName);
                setNewFolderName("");
                setShowNewFolder(false);
              }}
              className="inline-flex items-center gap-1.5"
            >
              <input
                type="text"
                maxLength={24}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name"
                className="min-h-10 w-32 rounded-full border border-white/15 bg-[var(--color-void)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
              />
              <button type="submit" className="min-h-10 rounded-full bg-[var(--color-signal)] px-3 text-xs font-medium text-[var(--color-void)]">
                Add
              </button>
              <button type="button" onClick={() => setShowNewFolder(false)} aria-label="Cancel folder" className="grid min-h-10 min-w-10 place-items-center text-[var(--color-steel)]">
                <X size={14} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              data-cursor
              onClick={() => setShowNewFolder(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-white/20 px-3.5 text-xs text-[var(--color-steel)] hover:border-white/40 hover:text-[var(--color-paper)]"
            >
              <FolderPlus size={13} aria-hidden="true" />
              New folder
            </button>
          )}
        </div>
      ) : null}

      {/* Side-by-side Saved Product Comparison */}
      {compareOpen && comparedItems.length >= 2 ? (
        <section aria-label="Product comparison" className="relative z-10 mt-6 overflow-x-auto rounded-3xl border border-white/15 bg-[var(--color-panel)] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg text-[var(--color-paper)]">Compare saved items</h2>
            <button type="button" onClick={() => setCompareOpen(false)} className="text-xs text-[var(--color-steel)] underline">
              Close
            </button>
          </div>
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/10">
                <th className="py-2 pr-4 font-mono text-[var(--color-steel)]">Attribute</th>
                {comparedItems.map((item) => (
                  <th key={item.id} className="px-3 py-2 font-medium text-[var(--color-paper)]">{item.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[var(--color-steel)]">
              <tr>
                <td className="py-2.5 pr-4 font-mono">Price</td>
                {comparedItems.map((item) => {
                  const live = liveById.get(item.id);
                  return (
                    <td key={item.id} className="px-3 py-2.5 font-mono text-[var(--color-signal)]">
                      {formatINR(live?.price ?? item.price)}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">Category</td>
                {comparedItems.map((item) => (
                  <td key={item.id} className="px-3 py-2.5">{item.categoryName || item.categorySlug}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">Fit &amp; stretch</td>
                {comparedItems.map((item) => {
                  const live = liveById.get(item.id);
                  const spec = buildProductSizeProfile({
                    name: item.name,
                    description: live?.description ?? "",
                    stock: live?.stock ?? 1,
                    category: { id: item.id, name: item.categoryName, slug: item.categorySlug },
                  });
                  return (
                    <td key={item.id} className="px-3 py-2.5">{spec.fitType} · {spec.fabricStretch}</td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono">Stock</td>
                {comparedItems.map((item) => {
                  const live = liveById.get(item.id);
                  return (
                    <td key={item.id} className="px-3 py-2.5 text-[var(--color-paper)]">
                      {live ? (live.stock > 0 ? `${live.stock} left` : "Out of stock") : "Check product"}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </section>
      ) : null}

      <div className="relative z-10 mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {filteredItems.map((item) => {
            const globalIndex = items.findIndex((x) => x.id === item.id);
            const live = liveById.get(item.id);
            const currentPrice = Number(live?.price ?? item.price);
            const priceDropMet = item.targetPrice != null && currentPrice <= item.targetPrice;
            const backInStock = item.savedStock === 0 && (live?.stock ?? 0) > 0;
            const isCompared = compareIds.includes(item.id);

            return (
              <motion.div
                key={item.id}
                layout={!reduceMotion}
                initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                transition={reduceMotion ? { duration: 0.12 } : enterTransition}
                className="min-w-0"
              >
                <SwipeActionRow
                  label={`${item.name} actions`}
                  actionWidth={104}
                  className="rounded-3xl"
                  actions={[
                    {
                      id: "bag",
                      label: "Bag",
                      icon: <ShoppingBag size={15} aria-hidden="true" />,
                      onSelect: () => addItemToBag(item),
                    },
                    {
                      id: "remove",
                      label: "Remove",
                      icon: <Heart size={15} aria-hidden="true" />,
                      destructive: true,
                      onSelect: () => removeWithUndo(item, globalIndex),
                    },
                  ]}
                >
                  <div className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-4">
                    <div className="relative">
                      <Link to={`/product/${toCleanSlug(item.slug || item.name)}`} data-cursor className="block">
                        <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-black/40">
                          {item.image ? (
                            <img src={item.image} alt={item.name} width={600} height={800} className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-3">
                          <h3 className="min-w-0 text-sm text-[var(--color-paper)]">{item.name}</h3>
                          <span className="font-mono shrink-0 rounded-full bg-black/30 px-2 py-1 text-xs text-[var(--color-signal)]">
                            {formatINR(live?.price ?? item.price)}
                          </span>
                        </div>
                      </Link>
                      <button
                        type="button"
                        data-cursor
                        aria-pressed={isCompared}
                        aria-label={isCompared ? `Remove ${item.name} from compare` : `Add ${item.name} to compare`}
                        onClick={() =>
                          setCompareIds((curr) =>
                            curr.includes(item.id)
                              ? curr.filter((id) => id !== item.id)
                              : curr.length < 4
                                ? [...curr, item.id]
                                : curr,
                          )
                        }
                        className={`absolute left-2 top-2 inline-flex min-h-9 items-center gap-1 rounded-full border px-2.5 text-[11px] backdrop-blur transition-colors ${
                          isCompared
                            ? "border-[var(--color-signal)] bg-[var(--color-signal)] text-[var(--color-void)]"
                            : "border-white/15 bg-[var(--color-void)]/75 text-[var(--color-paper)] hover:border-white/30"
                        }`}
                      >
                        <Scale size={11} aria-hidden="true" />
                        <span>{isCompared ? "Comparing" : "Compare"}</span>
                      </button>
                    </div>

                    {priceDropMet || backInStock ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {priceDropMet ? (
                          <span className="rounded-full bg-[var(--color-signal)]/15 px-2.5 py-0.5 font-mono text-[10px] text-[var(--color-signal)]">
                            Price watch hit (≤ ₹{item.targetPrice})
                          </span>
                        ) : null}
                        {backInStock ? (
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-[var(--color-paper)]">
                            Back in stock
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Folder assignment & Price Watch controls */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 text-xs">
                      <label className="inline-flex items-center gap-1.5 text-[var(--color-steel)]">
                        <span className="sr-only">Collection folder</span>
                        <select
                          value={item.folder ?? "Saved"}
                          onChange={(e) => setFolder(item.id, e.target.value)}
                          className="min-h-8 rounded-full border border-white/10 bg-[var(--color-void)] px-2.5 text-[11px] text-[var(--color-paper)] outline-none"
                        >
                          {folders.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </label>

                      <label className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/10 bg-[var(--color-void)] px-2.5 py-1 text-[11px] text-[var(--color-steel)]">
                        <Bell size={11} className="text-[var(--color-signal)]" aria-hidden="true" />
                        <span>Alert ≤ ₹</span>
                        <input
                          type="number"
                          min={0}
                          placeholder="—"
                          aria-label={`Price alert threshold for ${item.name}`}
                          value={item.targetPrice ?? ""}
                          onChange={(e) =>
                            setPriceWatch(item.id, e.target.value ? Number(e.target.value) : null)
                          }
                          className="w-14 bg-transparent font-mono text-[11px] text-[var(--color-paper)] outline-none"
                        />
                      </label>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="primary"
                        data-cursor
                        className="flex-1 !py-2 text-xs"
                        onClick={() => addItemToBag(item)}
                      >
                        Add to bag
                      </Button>
                      <button
                        type="button"
                        data-cursor
                        onClick={() => removeWithUndo(item, globalIndex)}
                        aria-label={`Remove ${item.name} from wishlist`}
                        className="grid min-h-12 min-w-12 place-items-center rounded-full border border-white/10 text-[var(--color-signal)] transition-colors hover:bg-white/5"
                      >
                        <HeartActionIcon active size={16} />
                      </button>
                    </div>
                  </div>
                </SwipeActionRow>
              </motion.div>
            );
          })}
        </AnimatePresence>

        <AnimatePresence>
          {filteredItems.length === 0 ? (
            <motion.div
              key="empty"
              className="col-span-full"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduceMotion ? { duration: 0.12 } : { ...enterTransition, delay: 0.18 }}
            >
              <StateMessage
                title={items.length === 0 ? "Your wishlist is empty" : `Nothing in "${activeFolder}" yet`}
                description={
                  items.length === 0
                    ? "Tap the heart on any product to save it here."
                    : "Move items into this collection or switch back to All."
                }
                action={
                  items.length === 0 ? (
                    <Link to="/shop" data-cursor className="text-[var(--color-signal)] underline">
                      Browse the shop
                    </Link>
                  ) : (
                    <Button variant="outline" onClick={() => setActiveFolder("all")}>
                      View all saved items
                    </Button>
                  )
                }
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <UndoToast
        open={Boolean(pending)}
        message={pending ? `Removed ${pending.item.name} from your wishlist.` : ""}
        onUndo={undo}
        onDismiss={dismissUndo}
      />
    </div>
  );
}
