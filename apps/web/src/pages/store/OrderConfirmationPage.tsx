import { CheckCircle2, MapPin, Package, ShieldCheck, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { useCustomerAuth } from "@/auth/customerAuth";
import { Mascot } from "@/components/mascot/Mascot";
import { MotionNumber } from "@/components/motion/MotionNumber";
import { Button } from "@/components/ui/Button";
import { useConcepts } from "@/features/reality/hooks/useReality";
import { StateMessage } from "@/components/ui/StateMessage";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  getOrderByNumberApi,
  readCachedConfirmedOrder,
  type OrderOut,
} from "@/lib/ordersApi";
import { formatINR } from "@/lib/pricing";

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get("email") ?? undefined;
  const customerAuth = useCustomerAuth();

  const [order, setOrder] = useState<OrderOut | null>(() =>
    orderNumber ? readCachedConfirmedOrder(orderNumber) : null,
  );
  const { data: concepts } = useConcepts({ page: 1 });
  const dailyConcept = concepts?.items?.length
    ? concepts.items[Math.floor(Date.now() / 86_400_000) % concepts.items.length]
    : null;
  const [loading, setLoading] = useState(!order);
  const [error, setError] = useState<string | null>(null);

  usePageMeta(
    order ? `Order ${order.order_number} | FSOCIETY` : "Order Confirmation | FSOCIETY",
    "Review your FSOCIETY order confirmation and delivery estimate.",
    orderNumber ? `/order-confirmation/${orderNumber}` : "/checkout",
  );

  useEffect(() => {
    if (!orderNumber) return;
    let active = true;
    const load = async () => {
      try {
        const token = customerAuth.isSignedIn ? await customerAuth.getToken() : null;
        const fresh = await getOrderByNumberApi(orderNumber, emailParam, token);
        if (active) {
          setOrder(fresh);
          setError(null);
        }
      } catch {
        if (active && !order) {
          setError("We could not retrieve this order confirmation.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [customerAuth, emailParam, order, orderNumber]);

  if (loading) {
    return (
      <div className="py-24 text-center font-mono text-xs uppercase tracking-[0.18em] text-[var(--color-steel)]">
        Loading order confirmation…
      </div>
    );
  }

  if (error || !order) {
    return (
      <StateMessage
        title="Order not found"
        description={error ?? "Check your order confirmation link or contact support."}
        action={
          <Link to="/shop" data-cursor className="text-[var(--color-signal)] underline">
            Back to shop
          </Link>
        }
      />
    );
  }

  const isCod = order.payment_method === "cod";

  return (
    <div className="relative mx-auto max-w-4xl py-10 pb-24">
      <div className="relative z-10 rounded-[6px] border border-[var(--line)] bg-[var(--paper-raised)] p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-6">
          <div className="flex items-start gap-4">
            <Mascot
              directions="/mascot-directions.webp"
              reactions="/mascot-reactions.webp"
              size={64}
              label="FSOCIETY celebration mascot"
              className="hidden sm:block"
            />
            <div>
              <span className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--orange)]/35 bg-[var(--orange-tint)] px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--orange-deep)]">
                <CheckCircle2 size={14} aria-hidden="true" />
                {isCod ? "COD order confirmed" : "Payment verified · Order confirmed"}
              </span>
              <h1 className="mt-4 font-display text-3xl text-[var(--ink)] sm:text-4xl">
                Thank you, {order.recipient_name}
              </h1>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Order ID:{" "}
                <MotionNumber value={order.order_number} variant="stagger" grouping={false} className="font-mono font-semibold text-[var(--ink)]" />
                {order.gateway_mode === "test_simulated" ? (
                  <span className="ml-2 rounded border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--color-steel)]">
                    Gateway test mode
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] px-4 py-3 text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-steel)]">
              Expected delivery
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-paper)]">
              <Truck size={14} className="text-[var(--color-signal)]" aria-hidden="true" />
              {order.estimated_delivery_window}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-[1.25fr_1fr]">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg text-[var(--color-paper)]">
              <Package size={17} className="text-[var(--color-signal)]" aria-hidden="true" />
              Items ordered
            </h2>
            <ul className="mt-4 space-y-4">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[var(--color-void)] p-3"
                >
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.product_name}
                      width={56}
                      height={64}
                      className="h-16 w-14 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-16 w-14 rounded-lg bg-black/40" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-[var(--color-paper)]">{item.product_name}</p>
                    <p className="mt-0.5 text-xs text-[var(--color-steel)]">
                      Qty {item.quantity}
                      {item.size ? ` · Size ${item.size}` : ""}
                    </p>
                  </div>
                  <span className="font-mono text-sm text-[var(--color-paper)]">
                    {formatINR(item.line_total_inr)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] p-5">
              <h2 className="font-display text-base text-[var(--color-paper)]">Payment summary</h2>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between text-[var(--color-steel)]">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatINR(order.subtotal_inr)}</span>
                </div>
                {Number(order.discount_inr) > 0 ? (
                  <div className="flex justify-between text-[var(--color-signal)]">
                    <span>Promo ({order.promo_code})</span>
                    <span className="font-mono">−{formatINR(order.discount_inr)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[var(--color-steel)]">
                  <span>Shipping</span>
                  <span className="font-mono">
                    {Number(order.shipping_fee_inr) === 0 ? "Free" : formatINR(order.shipping_fee_inr)}
                  </span>
                </div>
                {Number(order.cod_fee_inr) > 0 ? (
                  <div className="flex justify-between text-[var(--color-steel)]">
                    <span>COD handling fee</span>
                    <span className="font-mono">{formatINR(order.cod_fee_inr)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-[var(--line)] pt-3 text-sm font-medium text-[var(--ink)]">
                  <span>{isCod ? "Amount due on delivery" : "Total paid"}</span>
                  <span className="font-mono text-base font-semibold tabular-nums text-[var(--ink)]">
                    {formatINR(order.total_inr)}
                  </span>
                </div>
              </div>
              {order.razorpay_payment_id ? (
                <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-steel)]">
                  <ShieldCheck size={13} className="text-[var(--color-signal)]" aria-hidden="true" />
                  Ref: {order.razorpay_payment_id}
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[var(--color-void)] p-5 text-xs text-[var(--color-steel)]">
              <h2 className="flex items-center gap-1.5 font-display text-base text-[var(--color-paper)]">
                <MapPin size={15} className="text-[var(--color-signal)]" aria-hidden="true" />
                Shipping to
              </h2>
              <p className="mt-2 font-medium text-[var(--color-paper)]">{order.recipient_name}</p>
              <p className="mt-1">{order.address_line_1}</p>
              {order.address_line_2 ? <p>{order.address_line_2}</p> : null}
              <p>
                {order.city}, {order.state_or_region} {order.postal_code}
              </p>
              <p>{order.country}</p>
              <p className="mt-2 font-mono text-[var(--color-paper)]">{order.phone_number}</p>
              <p className="mt-0.5">{order.customer_email}</p>
            </div>
          </div>
        </div>

        <p className="mt-6 text-xs text-[var(--color-steel)]">
          Keep your order ID <strong className="font-mono text-[var(--color-paper)]">{order.order_number}</strong> for tracking or support inquiries. Automated email dispatch will connect once an email service is configured by the store owner.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[var(--ink-line)] bg-[#171512] p-4 text-[#F0EDE1]">
          <div className="font-mono text-xs">
            <span className="uppercase tracking-[0.16em] text-[#FF4D14]">FSOCIETY Specimen Stamp</span>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {order.order_number} · {formatINR(order.total_inr)}
            </p>
          </div>
          {dailyConcept ? (
            <Link
              to={`/reality/concepts/${dailyConcept.slug}`}
              className="font-mono text-xs text-[#D9D2C2] underline decoration-[#FF4D14] underline-offset-4 hover:text-[#F0EDE1]"
            >
              Read while it ships: {dailyConcept.title} ↗
            </Link>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/shop" data-cursor>
            <Button variant="primary">Continue shopping</Button>
          </Link>
          <Link
            to="/shipping"
            data-cursor
            className="inline-flex min-h-12 items-center rounded-full border border-white/15 px-5 text-xs text-[var(--color-paper)] hover:bg-white/5"
          >
            Shipping &amp; returns policy
          </Link>
        </div>
      </div>
    </div>
  );
}
