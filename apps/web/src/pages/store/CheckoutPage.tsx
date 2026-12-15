import { Check, Lock, MapPin, ShieldCheck, Truck, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useCustomerAuth } from "@/auth/customerAuth";
import { getShippingProfile, type ShippingProfile } from "@/auth/shippingProfile";
import { AnimatedNumber } from "@/components/feedback/AnimatedNumber";
import { Button } from "@/components/ui/Button";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  calculateShippingFee,
  COD_VERIFICATION_FEE_INR,
  estimatePincodeDelivery,
  FREE_SHIPPING_THRESHOLD_INR,
  normalizePincode,
} from "@/lib/pincodeServiceability";
import { productUsesApparelSizes } from "@/lib/productSizing";
import { useAddressBookStore } from "@/stores/addressBookStore";
import { useCartStore } from "@/stores/cartStore";

type PaymentMethod = "prepaid" | "cod";

const EMPTY_GUEST_SHIPPING: ShippingProfile & { email: string } = {
  email: "",
  phone_number: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  state_or_region: "",
  postal_code: "",
  country: "India",
};

export default function CheckoutPage() {
  usePageMeta("Checkout | FSOCIETY", "Review your bag, shipping total, and delivery details.", "/checkout");

  const items = useCartStore((state) => state.items);
  const totalPrice = useCartStore((state) => state.totalPrice());
  const requestCartItemSize = useCartStore((state) => state.requestCartItemSize);
  const customerAuth = useCustomerAuth();
  const savedAddresses = useAddressBookStore((state) => state.addresses);

  const [shipping, setShipping] = useState(EMPTY_GUEST_SHIPPING);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("prepaid");
  const [promoInput, setPromoInput] = useState("");
  const [promoNotice, setPromoNotice] = useState("");

  const itemMissingSize = items.find((item) =>
    productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) && !item.size,
  );

  useEffect(() => {
    if (itemMissingSize) requestCartItemSize(itemMissingSize.id);
  }, [itemMissingSize, requestCartItemSize]);

  // Pre-fill signed-in customer shipping details automatically when available,
  // while never blocking guest shoppers from proceeding directly.
  useEffect(() => {
    let active = true;
    const defaultLocal = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
    if (defaultLocal) {
      setSelectedAddressId(defaultLocal.id);
      setShipping((curr) => ({
        ...curr,
        email: customerAuth.email ?? curr.email,
        ...defaultLocal,
        address_line_2: defaultLocal.address_line_2 ?? "",
      }));
    }

    if (!customerAuth.isLoaded || !customerAuth.isSignedIn) {
      return () => { active = false; };
    }
    customerAuth.getToken().then(async (token) => {
      if (!token) return;
      const profile = await getShippingProfile(token);
      if (active && !defaultLocal) {
        setShipping((curr) => ({
          ...curr,
          email: customerAuth.email ?? curr.email,
          ...profile,
          address_line_2: profile.address_line_2 ?? "",
        }));
      }
    }).catch(() => {
      // Signed-in users without a saved profile yet can still enter details inline.
    });
    return () => { active = false; };
  }, [customerAuth, savedAddresses]);

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-[var(--color-steel)]">Your bag is empty.</p>
        <Link to="/shop" data-cursor className="mt-4 inline-block text-[var(--color-signal)] underline">
          Back to shop
        </Link>
      </div>
    );
  }

  if (itemMissingSize) {
    return (
      <div className="py-24 text-center">
        <p className="font-display text-2xl text-[var(--color-paper)]">Choose your sizes first</p>
        <p className="mt-3 text-sm text-[var(--color-steel)]">Select a size for each clothing item to continue.</p>
        <Link to="/shop" data-cursor className="mt-5 inline-block text-[var(--color-signal)] underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  const shippingFee = calculateShippingFee(totalPrice);
  const pincodeCheck = estimatePincodeDelivery(shipping.postal_code, totalPrice);
  const codAllowed = pincodeCheck ? pincodeCheck.codAvailable : true;
  const activePaymentMethod: PaymentMethod = codAllowed ? paymentMethod : "prepaid";
  const codFee = activePaymentMethod === "cod" ? COD_VERIFICATION_FEE_INR : 0;
  const grandTotal = totalPrice + shippingFee + codFee;

  const updateField = (key: keyof typeof EMPTY_GUEST_SHIPPING, value: string) => {
    setSelectedAddressId(null);
    setShipping((curr) => ({ ...curr, [key]: value }));
  };

  return (
    <div className="relative py-10 pb-24">
      <div
        className="pointer-events-none absolute -top-20 left-1/4 h-[420px] w-[420px] rounded-full blur-3xl"
        style={{ background: "var(--color-signal-dim)", opacity: 0.35 }}
      />

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
            {customerAuth.isSignedIn ? "Signed-in checkout" : "Guest & Express checkout"}
          </p>
          <h1 className="mt-2 font-display text-4xl text-[var(--color-paper)]">Checkout</h1>
        </div>
        {!customerAuth.isSignedIn ? (
          <Link
            to="/sign-in"
            onClick={() => window.sessionStorage.setItem("fsociety.checkout-after-signin", "1")}
            className="text-xs text-[var(--color-steel)] underline underline-offset-4 hover:text-[var(--color-paper)]"
          >
            Have an account? Sign in to autofill
          </Link>
        ) : null}
      </div>

      <div className="relative z-10 mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          {/* Saved Address Book Picker */}
          {savedAddresses.length > 0 ? (
            <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg text-[var(--color-paper)]">Saved addresses</h2>
                <Link to="/settings" className="text-xs text-[var(--color-signal)] underline">Manage</Link>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {savedAddresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      data-cursor
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setShipping((curr) => ({
                          ...curr,
                          ...addr,
                          address_line_2: addr.address_line_2 ?? "",
                        }));
                      }}
                      className={`rounded-2xl border p-3.5 text-left text-xs transition-colors ${
                        selected
                          ? "border-[var(--color-signal)] bg-[var(--color-signal)]/10"
                          : "border-white/10 bg-[var(--color-void)] hover:border-white/25"
                      }`}
                    >
                      <span className="flex items-center justify-between font-medium text-[var(--color-paper)]">
                        {addr.label}
                        {selected ? <Check size={13} className="text-[var(--color-signal)]" /> : null}
                      </span>
                      <span className="mt-1 block text-[var(--color-steel)]">
                        {addr.address_line_1}, {addr.city} {addr.postal_code}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Streamlined Single-Page Shipping Form */}
          <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
            <h2 className="font-display text-lg text-[var(--color-paper)]">Delivery address</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)]">
                Contact email
                <input
                  type="email"
                  autoComplete="email"
                  value={shipping.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)]">
                Mobile number
                <input
                  type="tel"
                  autoComplete="tel"
                  value={shipping.phone_number}
                  onChange={(e) => updateField("phone_number", e.target.value)}
                  placeholder="+91 98..."
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)]">
                PIN code (6 digits)
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  value={shipping.postal_code}
                  onChange={(e) => updateField("postal_code", normalizePincode(e.target.value))}
                  placeholder="600001"
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 font-mono text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)]">
                City / town
                <input
                  type="text"
                  autoComplete="address-level2"
                  value={shipping.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  placeholder={pincodeCheck?.cityHint ?? "Chennai"}
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)] sm:col-span-2">
                Street address
                <input
                  type="text"
                  autoComplete="address-line1"
                  value={shipping.address_line_1}
                  onChange={(e) => updateField("address_line_1", e.target.value)}
                  placeholder="House/Flat no., Building, Street"
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)]">
                State / Region
                <input
                  type="text"
                  autoComplete="address-level1"
                  value={shipping.state_or_region}
                  onChange={(e) => updateField("state_or_region", e.target.value)}
                  placeholder="Tamil Nadu"
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
              <label className="grid gap-1.5 text-xs text-[var(--color-steel)]">
                Country
                <input
                  type="text"
                  autoComplete="country-name"
                  value={shipping.country}
                  onChange={(e) => updateField("country", e.target.value)}
                  className="min-h-11 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-sm text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                />
              </label>
            </div>

            {pincodeCheck ? (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[var(--color-void)] px-4 py-3 text-xs text-[var(--color-paper)]">
                <MapPin size={14} className="text-[var(--color-signal)]" aria-hidden="true" />
                <span>{pincodeCheck.windowLabel}</span>
                <span className="text-[var(--color-steel)]">· {pincodeCheck.regionLabel}</span>
              </div>
            ) : null}
          </section>

          {/* Transparent Payment Selection */}
          <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
            <h2 className="font-display text-lg text-[var(--color-paper)]">Payment preference</h2>
            <p className="mt-1 text-xs text-[var(--color-steel)]">
              All charges are displayed upfront with no hidden fees.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                data-cursor
                aria-pressed={activePaymentMethod === "prepaid"}
                onClick={() => setPaymentMethod("prepaid")}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  activePaymentMethod === "prepaid"
                    ? "border-[var(--color-signal)] bg-[var(--color-signal)]/10"
                    : "border-white/10 bg-[var(--color-void)] hover:border-white/25"
                }`}
              >
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--color-signal)]" />
                <div>
                  <span className="block text-sm font-medium text-[var(--color-paper)]">UPI / Card (Prepaid)</span>
                  <span className="mt-1 block text-xs text-[var(--color-steel)]">
                    Priority dispatch · Zero COD fee
                  </span>
                </div>
              </button>

              <button
                type="button"
                data-cursor
                disabled={!codAllowed}
                aria-pressed={activePaymentMethod === "cod"}
                onClick={() => setPaymentMethod("cod")}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors disabled:opacity-45 ${
                  activePaymentMethod === "cod"
                    ? "border-[var(--color-signal)] bg-[var(--color-signal)]/10"
                    : "border-white/10 bg-[var(--color-void)] hover:border-white/25"
                }`}
              >
                <Wallet size={18} className="mt-0.5 shrink-0 text-[var(--color-steel)]" />
                <div>
                  <span className="block text-sm font-medium text-[var(--color-paper)]">Cash on Delivery</span>
                  <span className="mt-1 block text-xs text-[var(--color-steel)]">
                    {codAllowed
                      ? `+₹${COD_VERIFICATION_FEE_INR} COD handling fee (OTP verify at door)`
                      : "Unavailable for this pincode"}
                  </span>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Right: Transparent Order Summary & Gateway Status */}
        <div className="space-y-6">
          <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
            <h2 className="font-display text-lg text-[var(--color-paper)]">Order summary</h2>
            <ul className="mt-6 space-y-4">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-4">
                  {item.image ? (
                    <img src={item.image} alt={item.name} width={56} height={64} className="h-16 w-14 rounded-lg object-cover" />
                  ) : (
                    <div className="h-16 w-14 rounded-lg bg-black/40" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-[var(--color-paper)]">{item.name}</p>
                    <p className="text-xs text-[var(--color-steel)]">
                      Qty {item.quantity}{item.size ? ` · Size ${item.size}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-sm text-[var(--color-paper)]">
                    {item.currency} {(Number(item.price) * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!promoInput.trim()) return;
                setPromoNotice("No promotional coupon is active for this store session.");
              }}
              className="mt-6 flex gap-2 border-t border-white/10 pt-5"
            >
              <input
                type="text"
                aria-label="Promo code"
                value={promoInput}
                onChange={(e) => {
                  setPromoInput(e.target.value);
                  setPromoNotice("");
                }}
                placeholder="Promo code"
                className="min-h-11 flex-1 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-xs uppercase text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
              />
              <Button type="submit" variant="outline" className="!min-h-11 !px-4 !py-2 text-xs">
                Apply
              </Button>
            </form>
            {promoNotice ? <p className="mt-2 text-xs text-[var(--color-steel)]">{promoNotice}</p> : null}

            <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-xs">
              <div className="flex items-center justify-between text-[var(--color-steel)]">
                <span>Subtotal</span>
                <AnimatedNumber value={totalPrice} decimals={2} prefix={`${items[0].currency} `} />
              </div>
              <div className="flex items-center justify-between text-[var(--color-steel)]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck size={12} aria-hidden="true" /> Shipping
                </span>
                <span>
                  {shippingFee === 0
                    ? `Free (orders ₹${FREE_SHIPPING_THRESHOLD_INR}+)`
                    : `${items[0].currency} ${shippingFee.toFixed(2)}`}
                </span>
              </div>
              {codFee > 0 ? (
                <div className="flex items-center justify-between text-[var(--color-steel)]">
                  <span>COD verification &amp; handling</span>
                  <span>{items[0].currency} {codFee.toFixed(2)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-white/10 pt-3 text-base font-medium">
                <span className="text-[var(--color-paper)]">Order total</span>
                <span className="font-mono text-lg text-[var(--color-signal)]">
                  <AnimatedNumber value={grandTotal} decimals={2} prefix={`${items[0].currency} `} />
                </span>
              </div>
            </div>
          </section>

          <section aria-labelledby="checkout-payment-heading" className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-white/5 text-[var(--color-signal)]">
              <Lock size={18} aria-hidden="true" />
            </span>
            <h2 id="checkout-payment-heading" className="mt-3 font-display text-lg text-[var(--color-paper)]">
              Live payment gateway pending
            </h2>
            <p className="mt-2 text-xs leading-6 text-[var(--color-steel)]">
              Online UPI/card webhooks and server-side order recording are not yet connected on this deployment.
              No order has been placed and no payment has been collected. Your bag remains saved.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/shop" data-cursor className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-5 text-xs text-[var(--color-paper)] transition-colors hover:bg-white/5">
                Continue shopping
              </Link>
              <Link to="/shipping" data-cursor className="inline-flex min-h-11 items-center justify-center rounded-full px-4 text-xs text-[var(--color-steel)] underline underline-offset-4 hover:text-[var(--color-paper)]">
                Shipping &amp; COD policy
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
