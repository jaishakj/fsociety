import {
  AlertCircle,
  Check,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Tag,
  Truck,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCustomerAuth } from "@/auth/customerAuth";
import { getShippingProfile, type ShippingProfile } from "@/auth/shippingProfile";
import { PaymentBadges } from "@/components/shared/PaymentBadges";
import { Button } from "@/components/ui/Button";
import { extractApiErrorMessage } from "@/lib/apiError";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  cacheConfirmedOrder,
  createOrderApi,
  failPaymentApi,
  loadRazorpayCheckoutScript,
  retryPaymentApi,
  simulateTestPaymentApi,
  validatePromoApi,
  verifyPaymentApi,
  type OrderOut,
  type RazorpayCheckoutPayload,
} from "@/lib/ordersApi";
import {
  COD_VERIFICATION_FEE_INR,
  estimatePincodeDelivery,
  FREE_SHIPPING_THRESHOLD_INR,
  isValidIndianPincode,
  normalizePincode,
} from "@/lib/pincodeServiceability";
import { computeCheckoutTotals, formatINR, validatePromoLocally } from "@/lib/pricing";
import { productUsesApparelSizes } from "@/lib/productSizing";
import { useAddressBookStore } from "@/stores/addressBookStore";
import { useCartStore } from "@/stores/cartStore";

type PaymentMethod = "prepaid" | "cod";

interface CheckoutFormState extends ShippingProfile {
  email: string;
  recipient_name: string;
}

type FieldErrors = Partial<Record<keyof CheckoutFormState, string>>;

const EMPTY_GUEST_SHIPPING: CheckoutFormState = {
  recipient_name: "",
  email: "",
  phone_number: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  state_or_region: "",
  postal_code: "",
  country: "India",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeIndianMobileDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

function validateCheckoutForm(form: CheckoutFormState): FieldErrors {
  const errors: FieldErrors = {};
  if (form.recipient_name.trim().length < 2) {
    errors.recipient_name = "Enter the recipient's full name.";
  }
  if (!EMAIL_RE.test(form.email.trim())) {
    errors.email = "Enter a valid email address for order updates.";
  }
  const mobile = normalizeIndianMobileDigits(form.phone_number);
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    errors.phone_number = "Enter a valid 10-digit Indian mobile number.";
  }
  if (!isValidIndianPincode(form.postal_code.trim())) {
    errors.postal_code = "Enter a valid 6-digit Indian PIN code.";
  }
  if (form.address_line_1.trim().length < 5) {
    errors.address_line_1 = "Enter house/flat number, building, and street.";
  }
  if (form.city.trim().length < 2) {
    errors.city = "Enter your city or town.";
  }
  if (form.state_or_region.trim().length < 2) {
    errors.state_or_region = "Enter your state or region.";
  }
  return errors;
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `chk_${crypto.randomUUID()}`;
  }
  return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: unknown) => void) => void;
    };
  }
}

export default function CheckoutPage() {
  usePageMeta(
    "Checkout | FSOCIETY",
    "Complete your order with UPI/Card prepaid or Cash on Delivery.",
    "/checkout",
  );

  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const totalPrice = useCartStore((state) => state.totalPrice());
  const promoCode = useCartStore((state) => state.promoCode);
  const promoRemovedNotice = useCartStore((state) => state.promoRemovedNotice);
  const setPromoCode = useCartStore((state) => state.setPromoCode);
  const clearPromoNotice = useCartStore((state) => state.clearPromoNotice);
  const clearCart = useCartStore((state) => state.clearCart);
  const closeCartDrawer = useCartStore((state) => state.close);
  const requestCartItemSize = useCartStore((state) => state.requestCartItemSize);
  const customerAuth = useCustomerAuth();
  const savedAddresses = useAddressBookStore((state) => state.addresses);

  const [shipping, setShipping] = useState<CheckoutFormState>(() => {
    let checkedPin = "";
    try {
      checkedPin = window.sessionStorage.getItem("fsociety.checked-pincode") ?? "";
    } catch {
      checkedPin = "";
    }
    return {
      ...EMPTY_GUEST_SHIPPING,
      postal_code: normalizePincode(checkedPin),
    };
  });
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("prepaid");
  const [promoInput, setPromoInput] = useState("");
  const [promoNotice, setPromoNotice] = useState("");
  const [promoApplying, setPromoApplying] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [shakeActive, setShakeActive] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pendingGatewayOrder, setPendingGatewayOrder] = useState<{
    order: OrderOut;
    razorpay: RazorpayCheckoutPayload;
  } | null>(null);
  const [simulatingPayment, setSimulatingPayment] = useState(false);

  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  const cartSignature = useMemo(
    () =>
      `${items.map((i) => `${i.productId}:${i.size ?? ""}:${i.quantity}`).join("|")}::${paymentMethod}::${promoCode ?? ""}`,
    [items, paymentMethod, promoCode],
  );

  useEffect(() => {
    idempotencyKeyRef.current = makeIdempotencyKey();
    setPendingGatewayOrder(null);
  }, [cartSignature]);

  // Ensure bag drawer is closed upon landing on /checkout.
  useEffect(() => {
    closeCartDrawer();
  }, [closeCartDrawer]);

  const itemMissingSize = items.find(
    (item) => productUsesApparelSizes(item.categorySlug, item.categoryName, item.name) && !item.size,
  );

  useEffect(() => {
    if (itemMissingSize) requestCartItemSize(itemMissingSize.id);
  }, [itemMissingSize, requestCartItemSize]);

  // Pre-fill signed-in customer shipping details automatically when available,
  // while never overwriting edits the shopper has already typed.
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
    } else if (customerAuth.email) {
      setShipping((curr) => ({
        ...curr,
        email: curr.email || customerAuth.email || "",
      }));
    }

    if (!customerAuth.isLoaded || !customerAuth.isSignedIn) {
      return () => {
        active = false;
      };
    }
    customerAuth
      .getToken()
      .then(async (token) => {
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
      })
      .catch(() => {
        // Signed-in users without a saved profile yet can still enter details inline.
      });
    return () => {
      active = false;
    };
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
        <p className="mt-3 text-sm text-[var(--color-steel)]">
          Select a size for each clothing item to continue.
        </p>
        <Link to="/shop" data-cursor className="mt-5 inline-block text-[var(--color-signal)] underline">
          Continue shopping
        </Link>
      </div>
    );
  }

  const pincodeCheck = estimatePincodeDelivery(shipping.postal_code, totalPrice);
  const codAllowed = pincodeCheck ? pincodeCheck.codAvailable : true;
  const activePaymentMethod: PaymentMethod = codAllowed ? paymentMethod : "prepaid";
  const totals = computeCheckoutTotals({
    subtotal: totalPrice,
    paymentMethod: activePaymentMethod,
    promoCode,
    codAvailable: codAllowed,
  });

  const updateField = (key: keyof CheckoutFormState, value: string) => {
    setSelectedAddressId(null);
    setShipping((curr) => ({ ...curr, [key]: value }));
    if (fieldErrors[key]) {
      const nextErrors = validateCheckoutForm({ ...shipping, [key]: value });
      setFieldErrors((prev) => ({ ...prev, [key]: nextErrors[key] }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleFieldBlur = (key: keyof CheckoutFormState) => {
    const allErrors = validateCheckoutForm(shipping);
    setFieldErrors((prev) => ({ ...prev, [key]: allErrors[key] }));
  };

  const finishConfirmedOrder = (confirmedOrder: OrderOut) => {
    cacheConfirmedOrder(confirmedOrder);
    clearCart();
    navigate(
      `/order-confirmation/${encodeURIComponent(confirmedOrder.order_number)}?email=${encodeURIComponent(confirmedOrder.customer_email)}`,
      { replace: true },
    );
  };

  const openRazorpayGateway = async (order: OrderOut, razorpay: RazorpayCheckoutPayload) => {
    if (razorpay.gateway_mode === "test_simulated") {
      setPendingGatewayOrder({ order, razorpay });
      return;
    }

    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded || !window.Razorpay || !razorpay.key_id) {
      setSubmitError("Could not load Razorpay checkout. Your bag is saved — please try again.");
      return;
    }

    const rzp = new window.Razorpay({
      key: razorpay.key_id,
      amount: razorpay.amount_paise,
      currency: razorpay.currency,
      name: "FSOCIETY",
      description: `Order ${order.order_number}`,
      order_id: razorpay.razorpay_order_id,
      prefill: {
        name: order.recipient_name,
        email: order.customer_email,
        contact: order.phone_number,
      },
      theme: { color: "#ff2e43" },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          setIsSubmitting(true);
          const verifiedOrder = await verifyPaymentApi(order.id, response);
          finishConfirmedOrder(verifiedOrder);
        } catch (err: unknown) {
          setSubmitError(
            extractApiErrorMessage(
              err,
              "Payment verification failed. If money was debited, contact support with your Order ID.",
            ),
          );
          setIsSubmitting(false);
        }
      },
      modal: {
        ondismiss: async () => {
          try {
            await failPaymentApi(order.id, "Checkout modal closed before payment completion.");
          } catch {
            // Non-blocking.
          }
          setSubmitError("Payment was cancelled. Your bag is intact — retry whenever you are ready.");
          setIsSubmitting(false);
        },
      },
    });

    rzp.on("payment.failed", async () => {
      try {
        await failPaymentApi(order.id, "Payment failed at gateway.");
      } catch {
        // Non-blocking.
      }
      setSubmitError("Payment failed. Your bag has not been cleared — please try again or choose COD.");
      setIsSubmitting(false);
    });

    rzp.open();
  };

  const handleApplyPromo = async (event: React.FormEvent) => {
    event.preventDefault();
    const candidate = promoInput.trim();
    if (!candidate) return;
    clearPromoNotice();
    setPromoApplying(true);
    try {
      const serverResult = await validatePromoApi(candidate, totalPrice, activePaymentMethod);
      if (serverResult.valid && serverResult.code) {
        setPromoCode(serverResult.code);
        setPromoNotice(serverResult.message);
        setPromoInput("");
      } else {
        setPromoCode(null);
        setPromoNotice(serverResult.message);
      }
    } catch {
      const localCheck = validatePromoLocally(candidate, totalPrice);
      if (localCheck.valid && localCheck.code) {
        setPromoCode(localCheck.code);
        setPromoNotice(localCheck.message);
        setPromoInput("");
      } else {
        setPromoCode(null);
        setPromoNotice(localCheck.message);
      }
    } finally {
      setPromoApplying(false);
    }
  };

  const handlePlaceOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const errors = validateCheckoutForm(shipping);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError("Please fix the highlighted delivery details before placing your order.");
      setShakeActive(false);
      window.requestAnimationFrame(() => setShakeActive(true));
      window.setTimeout(() => setShakeActive(false), 320);
      const firstErrorKey = Object.keys(errors)[0];
      const errIdMap: Record<string, string> = {
        recipient_name: "checkout-err-recipient",
        email: "checkout-err-email",
        phone_number: "checkout-err-phone",
        postal_code: "checkout-err-pincode",
        city: "checkout-err-city",
        state_or_region: "checkout-err-state",
        address_line_1: "checkout-err-address",
      };
      const targetId = firstErrorKey ? errIdMap[firstErrorKey] : undefined;
      if (targetId) {
        window.requestAnimationFrame(() => {
          const el = document.querySelector<HTMLInputElement>(`[aria-describedby="${targetId}"]`);
          el?.focus();
        });
      }
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const token = customerAuth.isSignedIn ? await customerAuth.getToken() : null;
      const response = await createOrderApi(
        {
          items: items.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
            size: item.size ?? null,
          })),
          customer_email: shipping.email.trim(),
          recipient_name: shipping.recipient_name.trim(),
          phone_number: shipping.phone_number.trim(),
          address_line_1: shipping.address_line_1.trim(),
          address_line_2: shipping.address_line_2?.trim() || null,
          city: shipping.city.trim(),
          state_or_region: shipping.state_or_region.trim(),
          postal_code: shipping.postal_code.trim(),
          country: shipping.country.trim() || "India",
          payment_method: activePaymentMethod,
          promo_code: totals.appliedPromoCode,
          idempotency_key: idempotencyKeyRef.current,
        },
        token,
      );

      if (activePaymentMethod === "cod") {
        finishConfirmedOrder(response.order);
        return;
      }

      if (!response.razorpay) {
        setSubmitError("Could not initialize payment session. Please try again.");
        setIsSubmitting(false);
        return;
      }

      if (response.order.payment_status === "failed") {
        const retried = await retryPaymentApi(response.order.id);
        if (retried.razorpay) {
          await openRazorpayGateway(retried.order, retried.razorpay);
          return;
        }
      }

      await openRazorpayGateway(response.order, response.razorpay);
    } catch (err: unknown) {
      setSubmitError(
        extractApiErrorMessage(
          err,
          "Could not place order right now. Your bag and form details are preserved.",
        ),
      );
      setIsSubmitting(false);
    }
  };

  const handleTestModeAction = async (outcome: "success" | "fail" | "cancel") => {
    if (!pendingGatewayOrder || simulatingPayment) return;
    setSimulatingPayment(true);
    try {
      if (outcome === "success") {
        const paidOrder = await simulateTestPaymentApi(pendingGatewayOrder.order.id);
        finishConfirmedOrder(paidOrder);
        return;
      }
      const reason =
        outcome === "fail"
          ? "Test payment marked failed."
          : "Test payment cancelled by shopper.";
      await failPaymentApi(pendingGatewayOrder.order.id, reason);
      setPendingGatewayOrder(null);
      setIsSubmitting(false);
      setSubmitError(
        outcome === "fail"
          ? "Payment failed in test mode. Your bag is intact — retry or switch to COD."
          : "Payment cancelled. Your bag is intact — you can retry anytime.",
      );
      idempotencyKeyRef.current = makeIdempotencyKey();
    } catch (err: unknown) {
      setPendingGatewayOrder(null);
      setIsSubmitting(false);
      setSubmitError(
        extractApiErrorMessage(
          err,
          "Payment could not be completed. Your bag remains saved.",
        ),
      );
    } finally {
      setSimulatingPayment(false);
    }
  };

  return (
    <div className="relative py-10 pb-24">
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-[var(--orange-deep)]">
            {customerAuth.isSignedIn ? "Signed-in checkout" : "Guest & Express checkout"}
          </p>
          <h1 className="mt-2 font-display text-4xl text-[var(--ink)]">Checkout</h1>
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

      <form onSubmit={handlePlaceOrder} noValidate className="relative z-10 mt-8 scroll-mt-28 grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          {/* Saved Address Book Picker */}
          {savedAddresses.length > 0 ? (
            <section className="rounded-3xl border border-white/10 bg-[var(--color-panel)] p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg text-[var(--color-paper)]">Saved addresses</h2>
                <Link to="/settings" className="text-xs text-[var(--color-signal)] underline">
                  Manage
                </Link>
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
                        setFieldErrors({});
                      }}
                      className={`rounded-2xl border p-3.5 text-left text-xs transition-colors ${
                        selected
                          ? "border-[#FF4D14] bg-[#FFE7DB] text-[#171512]"
                          : "border-[var(--fg-line)] bg-[var(--surface-bg)] text-[var(--fg)] hover:border-[var(--fg-line-strong)]"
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
          <section className="rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6">
            <h2 className="font-display text-lg text-[var(--ink)]">Delivery address</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs text-[var(--muted)] sm:col-span-2">
                Recipient full name *
                <input
                  type="text"
                  autoComplete="name"
                  value={shipping.recipient_name}
                  onChange={(e) => updateField("recipient_name", e.target.value)}
                  onBlur={() => handleFieldBlur("recipient_name")}
                  placeholder="Full name for delivery"
                  aria-invalid={Boolean(fieldErrors.recipient_name)}
                  aria-describedby={fieldErrors.recipient_name ? "checkout-err-recipient" : undefined}
                  className={`min-h-11 rounded-[6px] border bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)] ${
                    fieldErrors.recipient_name ? "border-[#FF4D14]" : "border-[var(--line)]"
                  } ${shakeActive && fieldErrors.recipient_name ? "field-shake" : ""}`}
                />
                {fieldErrors.recipient_name ? (
                  <span id="checkout-err-recipient" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.recipient_name}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Contact email *
                <input
                  type="email"
                  autoComplete="email"
                  value={shipping.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  onBlur={() => handleFieldBlur("email")}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "checkout-err-email" : undefined}
                  className={`min-h-11 rounded-[6px] border bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)] ${
                    fieldErrors.email ? "border-[#FF4D14]" : "border-[var(--line)]"
                  } ${shakeActive && fieldErrors.email ? "field-shake" : ""}`}
                />
                {fieldErrors.email ? (
                  <span id="checkout-err-email" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.email}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Mobile number *
                <input
                  type="tel"
                  autoComplete="tel"
                  value={shipping.phone_number}
                  onChange={(e) => updateField("phone_number", e.target.value)}
                  onBlur={() => handleFieldBlur("phone_number")}
                  placeholder="+91 98..."
                  aria-invalid={Boolean(fieldErrors.phone_number)}
                  aria-describedby={fieldErrors.phone_number ? "checkout-err-phone" : undefined}
                  className={`min-h-11 rounded-[6px] border bg-[var(--paper)] px-3.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)] ${
                    fieldErrors.phone_number ? "border-[#FF4D14]" : "border-[var(--line)]"
                  } ${shakeActive && fieldErrors.phone_number ? "field-shake" : ""}`}
                />
                {fieldErrors.phone_number ? (
                  <span id="checkout-err-phone" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.phone_number}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                PIN code (6 digits) *
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  value={shipping.postal_code}
                  onChange={(e) => updateField("postal_code", normalizePincode(e.target.value))}
                  onBlur={() => handleFieldBlur("postal_code")}
                  placeholder="600001"
                  aria-invalid={Boolean(fieldErrors.postal_code)}
                  aria-describedby={fieldErrors.postal_code ? "checkout-err-pincode" : undefined}
                  className={`min-h-11 rounded-[6px] border bg-[var(--paper)] px-3.5 font-mono text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)] ${
                    fieldErrors.postal_code ? "border-[#FF4D14]" : "border-[var(--line)]"
                  } ${shakeActive && fieldErrors.postal_code ? "field-shake" : ""}`}
                />
                {fieldErrors.postal_code ? (
                  <span id="checkout-err-pincode" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.postal_code}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                City / town *
                <input
                  type="text"
                  autoComplete="address-level2"
                  value={shipping.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  onBlur={() => handleFieldBlur("city")}
                  placeholder="Your city or town"
                  aria-invalid={Boolean(fieldErrors.city)}
                  aria-describedby={fieldErrors.city ? "checkout-err-city" : undefined}
                  className="min-h-11 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)]"
                />
                {fieldErrors.city ? (
                  <span id="checkout-err-city" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.city}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)] sm:col-span-2">
                Street address *
                <input
                  type="text"
                  autoComplete="address-line1"
                  value={shipping.address_line_1}
                  onChange={(e) => updateField("address_line_1", e.target.value)}
                  onBlur={() => handleFieldBlur("address_line_1")}
                  placeholder="House/Flat no., Building, Street"
                  aria-invalid={Boolean(fieldErrors.address_line_1)}
                  aria-describedby={fieldErrors.address_line_1 ? "checkout-err-address1" : undefined}
                  className="min-h-11 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)]"
                />
                {fieldErrors.address_line_1 ? (
                  <span id="checkout-err-address1" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.address_line_1}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)] sm:col-span-2">
                Landmark / Apartment details (optional)
                <input
                  type="text"
                  autoComplete="address-line2"
                  value={shipping.address_line_2 ?? ""}
                  onChange={(e) => updateField("address_line_2", e.target.value)}
                  placeholder="Near landmark, floor, gate code"
                  className="min-h-11 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)]"
                />
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                State / Region *
                <input
                  type="text"
                  autoComplete="address-level1"
                  value={shipping.state_or_region}
                  onChange={(e) => updateField("state_or_region", e.target.value)}
                  onBlur={() => handleFieldBlur("state_or_region")}
                  placeholder="Your state or region"
                  aria-invalid={Boolean(fieldErrors.state_or_region)}
                  aria-describedby={fieldErrors.state_or_region ? "checkout-err-state" : undefined}
                  className="min-h-11 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)]"
                />
                {fieldErrors.state_or_region ? (
                  <span id="checkout-err-state" role="alert" className="text-[11px] font-medium text-[var(--orange-deep)]">{fieldErrors.state_or_region}</span>
                ) : null}
              </label>

              <label className="grid gap-1.5 text-xs text-[var(--muted)]">
                Country
                <input
                  type="text"
                  autoComplete="country-name"
                  value={shipping.country}
                  onChange={(e) => updateField("country", e.target.value)}
                  className="min-h-11 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-3.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--orange)]"
                />
              </label>
            </div>

            {pincodeCheck ? (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] px-4 py-3 text-xs text-[var(--ink)]">
                <MapPin size={14} className="text-[var(--orange-deep)]" aria-hidden="true" />
                <span>{pincodeCheck.windowLabel}</span>
                <span className="text-[var(--muted)]">· {pincodeCheck.regionLabel}</span>
              </div>
            ) : null}
          </section>

          {/* Transparent Payment Selection */}
          <section className="rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6">
            <h2 className="font-display text-lg text-[var(--ink)]">Payment preference</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              All charges are displayed upfront with no hidden fees.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                data-cursor
                aria-pressed={activePaymentMethod === "prepaid"}
                onClick={() => setPaymentMethod("prepaid")}
                className={`flex items-start gap-3 rounded-[6px] border p-4 text-left transition-colors ${
                  activePaymentMethod === "prepaid"
                    ? "border-[var(--orange)] bg-[var(--orange-tint)]"
                    : "border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink-soft)]"
                }`}
              >
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[var(--orange-deep)]" />
                <div>
                  <span className="block text-sm font-medium text-[var(--ink)]">
                    UPI / Card / NetBanking (Prepaid)
                  </span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">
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
                className={`flex items-start gap-3 rounded-[6px] border p-4 text-left transition-colors disabled:opacity-45 ${
                  activePaymentMethod === "cod"
                    ? "border-[var(--orange)] bg-[var(--orange-tint)]"
                    : "border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink-soft)]"
                }`}
              >
                <Wallet size={18} className="mt-0.5 shrink-0 text-[var(--ink-soft)]" />
                <div>
                  <span className="block text-sm font-medium text-[var(--ink)]">
                    Cash on Delivery
                  </span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">
                    {codAllowed
                      ? `+₹${COD_VERIFICATION_FEE_INR} COD handling fee (OTP verify at door)`
                      : "Unavailable for this pincode"}
                  </span>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Right: Order Summary & Place Order */}
        <div className="space-y-6">
          <section className="rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6">
            <h2 className="font-display text-lg text-[var(--ink)]">Order summary</h2>
            <ul className="mt-6 space-y-4">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-4">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      width={56}
                      height={64}
                      className="h-16 w-14 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-16 w-14 rounded-lg bg-black/40" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-[var(--color-paper)]">{item.name}</p>
                    <p className="text-xs text-[var(--color-steel)]">
                      Qty {item.quantity}
                      {item.size ? ` · Size ${item.size}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-sm text-[var(--color-paper)]">
                    {formatINR(Number(item.price) * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-white/10 pt-5">
              {totals.appliedPromoCode ? (
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-paper)]">
                    <Tag size={13} className="text-[var(--color-signal)]" aria-hidden="true" />
                    Promo <strong className="font-mono">{totals.appliedPromoCode}</strong> applied
                  </span>
                  <button
                    type="button"
                    data-cursor
                    onClick={() => {
                      setPromoCode(null);
                      setPromoNotice("");
                    }}
                    className="text-xs text-[var(--color-steel)] underline hover:text-[var(--color-paper)]"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Promo code"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setPromoNotice("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleApplyPromo(e);
                      }
                    }}
                    placeholder="Promo code"
                    className="min-h-11 flex-1 rounded-xl border border-white/10 bg-[var(--color-void)] px-3.5 text-xs uppercase text-[var(--color-paper)] outline-none focus:border-[var(--color-signal)]"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={promoApplying || !promoInput.trim()}
                    onClick={handleApplyPromo}
                    className="!min-h-11 !px-4 !py-2 text-xs"
                  >
                    {promoApplying ? "Checking…" : "Apply"}
                  </Button>
                </div>
              )}
              {promoRemovedNotice ? (
                <p className="mt-2 text-xs text-[var(--color-signal)]">{promoRemovedNotice}</p>
              ) : promoNotice ? (
                <p className="mt-2 text-xs text-[var(--color-steel)]">{promoNotice}</p>
              ) : null}
            </div>

            <div className="mt-6 space-y-2 border-t border-[var(--line)] pt-4 text-xs">
              <div className="flex items-center justify-between text-[var(--muted)]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[var(--ink)]">{formatINR(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 ? (
                <div className="flex items-center justify-between text-[var(--orange-deep)]">
                  <span>Promo ({totals.appliedPromoCode})</span>
                  <span className="font-mono">−{formatINR(totals.discount)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Truck size={12} aria-hidden="true" /> Shipping
                </span>
                <span className="font-mono">
                  {totals.shippingFee === 0
                    ? `Free (orders ₹${FREE_SHIPPING_THRESHOLD_INR.toLocaleString("en-IN")}+)`
                    : formatINR(totals.shippingFee)}
                </span>
              </div>
              {totals.codFee > 0 ? (
                <div className="flex items-center justify-between text-[var(--muted)]">
                  <span>COD verification &amp; handling</span>
                  <span className="font-mono">{formatINR(totals.codFee)}</span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-[var(--line)] pt-3 text-base font-medium">
                <span className="text-[var(--ink)]">Order total</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
                  {formatINR(totals.grandTotal)}
                </span>
              </div>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-[6px] border border-[var(--orange)]/40 bg-[var(--orange-tint)] p-3.5 text-xs text-[var(--ink)]"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-[var(--orange-deep)]" aria-hidden="true" />
                <div className="flex-1">
                  <p>{submitError}</p>
                </div>
              </div>
            ) : null}

            <div className="mt-6 space-y-3">
              <Button
                type="submit"
                variant="heat"
                disabled={isSubmitting}
                className="w-full"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
                    Processing…
                  </span>
                ) : activePaymentMethod === "cod" ? (
                  `Place COD order · ${formatINR(totals.grandTotal)}`
                ) : (
                  `Place order & pay · ${formatINR(totals.grandTotal)}`
                )}
              </Button>

              <div className="flex justify-center pt-1">
                <PaymentBadges compact />
              </div>

              <div className="flex flex-wrap justify-center gap-4 pt-1 text-xs">
                <Link to="/shop" data-cursor className="text-[var(--color-steel)] underline underline-offset-4 hover:text-[var(--color-paper)]">
                  Continue shopping
                </Link>
                <Link to="/shipping" data-cursor className="text-[var(--color-steel)] underline underline-offset-4 hover:text-[var(--color-paper)]">
                  Shipping &amp; COD policy
                </Link>
              </div>
            </div>
          </section>
        </div>
      </form>

      {/* Razorpay Test Mode Simulator Modal (used only when live Razorpay keys are absent) */}
      {pendingGatewayOrder ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-gateway-title"
          className="fixed inset-0 z-[1000] grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[var(--color-panel)] p-6 shadow-2xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-signal)]">
              Razorpay Test Mode
            </p>
            <h2 id="test-gateway-title" className="mt-2 font-display text-2xl text-[var(--color-paper)]">
              Complete test payment
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--color-steel)]">
              Order <strong className="font-mono text-[var(--color-paper)]">{pendingGatewayOrder.order.order_number}</strong> for{" "}
              <strong className="font-mono text-[var(--color-paper)]">{formatINR(pendingGatewayOrder.order.total_inr)}</strong> is awaiting payment verification.
              Live Razorpay keys are not set in this environment, so you can test every outcome below.
            </p>

            <div className="mt-6 space-y-2.5">
              <Button
                type="button"
                variant="primary"
                disabled={simulatingPayment}
                onClick={() => void handleTestModeAction("success")}
                className="w-full"
              >
                {simulatingPayment ? "Verifying…" : "Simulate Payment Success"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={simulatingPayment}
                onClick={() => void handleTestModeAction("fail")}
                className="w-full"
              >
                Simulate Payment Failure
              </Button>
              <button
                type="button"
                disabled={simulatingPayment}
                onClick={() => void handleTestModeAction("cancel")}
                className="mt-1 block w-full py-2 text-center text-xs text-[var(--color-steel)] underline hover:text-[var(--color-paper)]"
              >
                Cancel and return to checkout
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
