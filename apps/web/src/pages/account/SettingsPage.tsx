import { Download, MapPin, Plus, Shield, Sparkles, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { HoldToConfirmButton } from "@/components/interactions/HoldToConfirmButton";
import { SortableList } from "@/components/interactions/SortableList";
import { Button } from "@/components/ui/Button";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useCategories } from "@/hooks/useProducts";
import { normalizePincode } from "@/lib/pincodeServiceability";
import { useAddressBookStore } from "@/stores/addressBookStore";
import { useCartStore } from "@/stores/cartStore";
import { usePreferencesStore, type MotionPreference } from "@/stores/preferencesStore";
import { useRealityProgressStore } from "@/stores/realityProgressStore";
import { useRecentlyViewedStore } from "@/stores/recentlyViewedStore";
import { useWishlistStore } from "@/stores/wishlistStore";
import { useTheme } from "@/theme/ThemeProvider";

const STYLE_COLORS = ["Black", "Red", "Green", "Blue", "Pink", "White"] as const;
const FIT_OPTIONS = [
  { id: "relaxed", label: "Relaxed" },
  { id: "regular", label: "Regular" },
  { id: "tailored", label: "Tailored" },
] as const;

export default function SettingsPage() {
  usePageMeta("Settings & Preferences | FSOCIETY", "Manage accessibility, style profile, address book, notifications, and privacy.", "/settings");

  const { theme, toggleTheme } = useTheme();
  const { data: categories } = useCategories();

  const prefs = usePreferencesStore();
  const addresses = useAddressBookStore((state) => state.addresses);
  const upsertAddress = useAddressBookStore((state) => state.upsertAddress);
  const removeAddress = useAddressBookStore((state) => state.removeAddress);
  const setDefaultAddress = useAddressBookStore((state) => state.setDefault);
  const reorderAddresses = useAddressBookStore((state) => state.reorder);
  const clearAddresses = useAddressBookStore((state) => state.clear);

  const clearCart = useCartStore((state) => state.clearCart);
  const clearWishlist = useWishlistStore((state) => state.clear);
  const clearRecent = useRecentlyViewedStore((state) => state.clear);
  const resetReality = useRealityProgressStore((state) => state.reset);

  const [newAddrLabel, setNewAddrLabel] = useState("");
  const [newAddrPhone, setNewAddrPhone] = useState("");
  const [newAddrLine1, setNewAddrLine1] = useState("");
  const [newAddrCity, setNewAddrCity] = useState("");
  const [newAddrState, setNewAddrState] = useState("");
  const [newAddrPin, setNewAddrPin] = useState("");
  const [clearedNotice, setClearedNotice] = useState("");

  const addAddress = (e: FormEvent) => {
    e.preventDefault();
    if (!newAddrLabel.trim() || !newAddrLine1.trim() || !newAddrPin.trim()) return;
    upsertAddress({
      label: newAddrLabel.trim(),
      phone_number: newAddrPhone.trim(),
      address_line_1: newAddrLine1.trim(),
      address_line_2: null,
      city: newAddrCity.trim(),
      state_or_region: newAddrState.trim(),
      postal_code: newAddrPin.trim(),
      country: "India",
      isDefault: addresses.length === 0,
    });
    setNewAddrLabel("");
    setNewAddrPhone("");
    setNewAddrLine1("");
    setNewAddrCity("");
    setNewAddrState("");
    setNewAddrPin("");
  };

  const exportUserData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      preferences: {
        motionPreference: prefs.motionPreference,
        measurementUnit: prefs.measurementUnit,
        styleProfile: prefs.styleProfile,
        measurements: prefs.measurements,
        notifications: prefs.notifications,
        consent: prefs.consent,
        recentSearches: prefs.recentSearches,
      },
      addresses,
      cartItems: useCartStore.getState().items,
      wishlistItems: useWishlistStore.getState().items,
      recentViews: useRecentlyViewedStore.getState().items,
      realityProgress: {
        readSlugs: useRealityProgressStore.getState().readSlugs,
        streakDays: useRealityProgressStore.getState().streakDays,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "fsociety-my-data.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const clearAllLocalData = () => {
    clearCart();
    clearWishlist();
    clearRecent();
    clearAddresses();
    resetReality();
    prefs.resetAll();
    setClearedNotice("All local store data, saved lists, and preferences have been cleared.");
  };

  const toggleCategoryPref = (slug: string) => {
    const curr = prefs.styleProfile.categories;
    prefs.updateStyleProfile({
      categories: curr.includes(slug) ? curr.filter((c) => c !== slug) : [...curr, slug],
    });
  };

  const toggleColorPref = (color: string) => {
    const curr = prefs.styleProfile.colors;
    prefs.updateStyleProfile({
      colors: curr.includes(color) ? curr.filter((c) => c !== color) : [...curr, color],
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-10 pb-24">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-signal)]">
          FSOCIETY / SETTINGS
        </p>
        <h1 className="mt-2 font-display text-4xl text-[var(--color-paper)]">Preferences &amp; Controls</h1>
        <p className="mt-2 text-sm text-[var(--color-steel)]">
          Customize accessibility, personal style filters, multiple delivery addresses, and opt-in privacy.
        </p>
      </div>

      {/* Accessibility & Units */}
      <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
        <h2 className="font-display text-xl text-[var(--color-paper)]">Display &amp; Accessibility</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-[var(--color-paper)]">Theme</p>
            <Button type="button" variant="outline" onClick={toggleTheme} className="mt-2 !min-h-10 !px-4 !py-1.5 text-xs">
              Current: {theme === "dark" ? "Dark noir" : "Light paper"}
            </Button>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--color-paper)]">Motion preference</p>
            <div role="group" aria-label="Motion preference" className="mt-2 flex flex-wrap gap-1.5">
              {(["system", "reduce", "full"] as MotionPreference[]).map((pref) => (
                <button
                  key={pref}
                  type="button"
                  data-cursor
                  aria-pressed={prefs.motionPreference === pref}
                  onClick={() => prefs.setMotionPreference(pref)}
                  className={`rounded-full border px-3 py-1.5 text-xs capitalize transition-colors ${
                    prefs.motionPreference === pref
                      ? "border-[var(--color-signal)] bg-[var(--color-signal)]/15 text-[var(--color-signal)]"
                      : "border-white/10 text-[var(--color-steel)] hover:text-[var(--color-paper)]"
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--color-paper)]">Size chart units</p>
            <div role="group" aria-label="Measurement units" className="mt-2 flex gap-1.5">
              {(["cm", "in"] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  data-cursor
                  aria-pressed={prefs.measurementUnit === unit}
                  onClick={() => prefs.setMeasurementUnit(unit)}
                  className={`rounded-full border px-3.5 py-1.5 font-mono text-xs uppercase transition-colors ${
                    prefs.measurementUnit === unit
                      ? "border-[var(--color-signal)] bg-[var(--color-signal)]/15 text-[var(--color-signal)]"
                      : "border-white/10 text-[var(--color-steel)] hover:text-[var(--color-paper)]"
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Personal Style Profile */}
      <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl text-[var(--color-paper)]">
              <Sparkles size={18} className="text-[var(--color-signal)]" aria-hidden="true" />
              Personal style profile
            </h2>
            <p className="mt-1 text-xs text-[var(--color-steel)]">
              Optional preferences used to rank &ldquo;Picked for your style&rdquo; recommendations on Home.
            </p>
          </div>
          <button
            type="button"
            data-cursor
            onClick={prefs.resetStyleProfile}
            className="text-xs text-[var(--color-steel)] underline underline-offset-4 hover:text-[var(--color-signal)]"
          >
            Reset style profile
          </button>
        </div>

        <div className="mt-5 space-y-5 text-xs">
          {categories && categories.length > 0 ? (
            <div>
              <p className="mb-2 text-[var(--color-paper)]">Preferred categories</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const active = prefs.styleProfile.categories.includes(cat.slug);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-cursor
                      aria-pressed={active}
                      onClick={() => toggleCategoryPref(cat.slug)}
                      className={`rounded-full border px-3.5 py-1.5 transition-colors ${
                        active
                          ? "border-[var(--color-signal)] bg-[var(--color-signal)]/15 text-[var(--color-signal)]"
                          : "border-white/10 text-[var(--color-steel)] hover:text-[var(--color-paper)]"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-[var(--color-paper)]">Preferred colours</p>
            <div className="flex flex-wrap gap-2">
              {STYLE_COLORS.map((c) => {
                const active = prefs.styleProfile.colors.includes(c.toLowerCase());
                return (
                  <button
                    key={c}
                    type="button"
                    data-cursor
                    aria-pressed={active}
                    onClick={() => toggleColorPref(c.toLowerCase())}
                    className={`rounded-full border px-3.5 py-1.5 transition-colors ${
                      active
                        ? "border-[var(--color-signal)] bg-[var(--color-signal)]/15 text-[var(--color-signal)]"
                        : "border-white/10 text-[var(--color-steel)] hover:text-[var(--color-paper)]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-[var(--color-paper)]">Preferred fit</p>
              <div className="flex flex-wrap gap-2">
                {FIT_OPTIONS.map((fit) => (
                  <button
                    key={fit.id}
                    type="button"
                    data-cursor
                    aria-pressed={prefs.styleProfile.fit === fit.id}
                    onClick={() =>
                      prefs.updateStyleProfile({
                        fit: prefs.styleProfile.fit === fit.id ? null : fit.id,
                      })
                    }
                    className={`rounded-full border px-3.5 py-1.5 transition-colors ${
                      prefs.styleProfile.fit === fit.id
                        ? "border-[var(--color-signal)] bg-[var(--color-signal)]/15 text-[var(--color-signal)]"
                        : "border-white/10 text-[var(--color-steel)] hover:text-[var(--color-paper)]"
                    }`}
                  >
                    {fit.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="grid gap-1.5 text-[var(--color-paper)]">
              Max comfortable budget (INR)
              <input
                type="number"
                min={0}
                placeholder="No limit"
                value={prefs.styleProfile.maxBudget ?? ""}
                onChange={(e) =>
                  prefs.updateStyleProfile({
                    maxBudget: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 font-mono text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Multi-address Book using SortableList */}
      <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl text-[var(--color-paper)]">
              <MapPin size={18} className="text-[var(--color-signal)]" aria-hidden="true" />
              Address book
            </h2>
            <p className="mt-1 text-xs text-[var(--color-steel)]">
              Save multiple delivery addresses and reorder priority for express checkout.
            </p>
          </div>
          <Link to="/account" className="text-xs text-[var(--color-paper)] underline underline-offset-4">
            Account profile
          </Link>
        </div>

        {addresses.length > 0 ? (
          <div className="mt-5">
            <SortableList
              items={addresses}
              onReorder={reorderAddresses}
              itemLabel={(addr) => addr.label}
              label="Saved shipping addresses"
              renderItem={(addr) => (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--color-paper)]">{addr.label}</span>
                      {addr.isDefault ? (
                        <span className="rounded-full bg-[var(--color-signal)]/15 px-2 py-0.5 text-[10px] text-[var(--color-signal)]">
                          Default
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-[var(--color-steel)]">
                      {addr.address_line_1}, {addr.city}, {addr.postal_code} · {addr.phone_number}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!addr.isDefault ? (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[var(--color-paper)] hover:border-[var(--color-signal)]"
                      >
                        Set default
                      </button>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Remove ${addr.label}`}
                      onClick={() => removeAddress(addr.id)}
                      className="rounded-full p-1.5 text-[var(--color-steel)] hover:text-[var(--color-signal)]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            />
          </div>
        ) : null}

        <form onSubmit={addAddress} className="mt-5 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
          <input required placeholder="Label (Home, Studio)" value={newAddrLabel} onChange={(e) => setNewAddrLabel(e.target.value)} className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]" />
          <input required placeholder="Mobile number" value={newAddrPhone} onChange={(e) => setNewAddrPhone(e.target.value)} className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]" />
          <input required placeholder="PIN code" maxLength={6} value={newAddrPin} onChange={(e) => setNewAddrPin(normalizePincode(e.target.value))} className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 font-mono text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]" />
          <input required placeholder="Street address" value={newAddrLine1} onChange={(e) => setNewAddrLine1(e.target.value)} className="min-h-10 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)] sm:col-span-2" />
          <div className="flex gap-2">
            <input required placeholder="City" value={newAddrCity} onChange={(e) => setNewAddrCity(e.target.value)} className="min-h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]" />
            <input placeholder="State" value={newAddrState} onChange={(e) => setNewAddrState(e.target.value)} className="min-h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-[var(--color-void)] px-3 text-xs text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]" />
          </div>
          <Button type="submit" variant="outline" className="sm:col-span-3 !min-h-10 !py-2 text-xs">
            <Plus size={14} className="mr-1.5" aria-hidden="true" /> Add address
          </Button>
        </form>
      </section>

      {/* Opt-In Notifications & DPDP Privacy Controls */}
      <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-xl text-[var(--color-paper)]">
          <Shield size={18} className="text-[var(--color-signal)]" aria-hidden="true" />
          Opt-in Notifications &amp; Privacy
        </h2>
        <p className="mt-1 text-xs text-[var(--color-steel)]">
          All promotional and personalization toggles default to OFF. Nothing is pre-selected.
        </p>

        <div className="mt-5 grid gap-3 text-xs sm:grid-cols-2">
          {(
            [
              ["restock", "Back-in-stock alerts"],
              ["priceDrop", "Price-watch alerts"],
              ["drops", "Early-access drops"],
              ["channelEmail", "Email channel opt-in"],
              ["channelWhatsapp", "WhatsApp updates opt-in"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-[var(--color-void)] px-4 py-3 text-[var(--color-paper)]">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={prefs.notifications[key]}
                onChange={(e) => prefs.updateNotifications({ [key]: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-signal)]"
              />
            </label>
          ))}

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/10 bg-[var(--color-void)] px-4 py-3 text-[var(--color-paper)]">
            <span>Personalization recommendations</span>
            <input
              type="checkbox"
              checked={prefs.consent.personalization}
              onChange={(e) =>
                prefs.setConsent({
                  decided: true,
                  functional: true,
                  personalization: e.target.checked,
                })
              }
              className="h-4 w-4 accent-[var(--color-signal)]"
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
          <Button type="button" variant="outline" onClick={exportUserData} className="!min-h-11 !px-5 text-xs">
            <Download size={14} className="mr-2" aria-hidden="true" /> Export my data (JSON)
          </Button>
          <HoldToConfirmButton
            icon={<Trash2 size={14} />}
            duration={1200}
            onConfirm={clearAllLocalData}
            className="!min-h-11 !px-5 text-xs"
          >
            Hold to clear local data
          </HoldToConfirmButton>
        </div>
        {clearedNotice ? (
          <p role="status" className="mt-3 text-xs text-[var(--color-signal)]">{clearedNotice}</p>
        ) : null}
      </section>
    </div>
  );
}
