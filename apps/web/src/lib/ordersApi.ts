import { api, withAuth } from "@/lib/api";

export interface OrderItemOut {
  id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  size: string | null;
  quantity: number;
  unit_price_inr: string;
  line_total_inr: string;
  image_url: string | null;
}

export interface OrderOut {
  id: string;
  order_number: string;
  customer_email: string;
  recipient_name: string;
  phone_number: string;
  address_line_1: string;
  address_line_2: string | null;
  city: string;
  state_or_region: string;
  postal_code: string;
  country: string;
  payment_method: "prepaid" | "cod";
  payment_status: "pending" | "paid" | "failed" | "cod_pending";
  order_status: "pending_payment" | "confirmed" | "failed" | "cancelled";
  promo_code: string | null;
  subtotal_inr: string;
  discount_inr: string;
  shipping_fee_inr: string;
  cod_fee_inr: string;
  total_inr: string;
  currency: string;
  gateway_mode: "razorpay" | "test_simulated" | "cod";
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  estimated_delivery_window: string;
  failure_reason: string | null;
  paid_at: string | null;
  created_at: string;
  items: OrderItemOut[];
}

export interface RazorpayCheckoutPayload {
  key_id: string | null;
  razorpay_order_id: string;
  amount_paise: number;
  currency: string;
  gateway_mode: "razorpay" | "test_simulated";
}

export interface OrderCreateResponse {
  order: OrderOut;
  razorpay: RazorpayCheckoutPayload | null;
}

export interface OrderCreateInput {
  items: Array<{
    product_id: string;
    quantity: number;
    size: string | null;
  }>;
  customer_email: string;
  recipient_name: string;
  phone_number: string;
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  state_or_region: string;
  postal_code: string;
  country: string;
  payment_method: "prepaid" | "cod";
  promo_code?: string | null;
  idempotency_key?: string;
}

export interface PromoValidationResponse {
  valid: boolean;
  code: string | null;
  discount_inr: string;
  shipping_fee_inr: string;
  cod_fee_inr: string;
  total_inr: string;
  message: string;
}

export async function validatePromoApi(
  code: string,
  subtotalInr: number,
  paymentMethod: "prepaid" | "cod" = "prepaid",
): Promise<PromoValidationResponse> {
  const { data } = await api.post<PromoValidationResponse>("/orders/promo/validate", {
    code,
    subtotal_inr: subtotalInr,
    payment_method: paymentMethod,
  });
  return data;
}

export async function createOrderApi(
  payload: OrderCreateInput,
  token?: string | null,
): Promise<OrderCreateResponse> {
  const { data } = await api.post<OrderCreateResponse>(
    "/orders",
    payload,
    token ? withAuth(token) : undefined,
  );
  return data;
}

export async function verifyPaymentApi(
  orderId: string,
  payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  },
): Promise<OrderOut> {
  const { data } = await api.post<OrderOut>(`/orders/${orderId}/verify-payment`, payload);
  return data;
}

export async function simulateTestPaymentApi(orderId: string): Promise<OrderOut> {
  const { data } = await api.post<OrderOut>(`/orders/${orderId}/simulate-test-payment`);
  return data;
}

export async function failPaymentApi(orderId: string, reason?: string): Promise<OrderOut> {
  const { data } = await api.post<OrderOut>(`/orders/${orderId}/fail-payment`, { reason });
  return data;
}

export async function retryPaymentApi(orderId: string): Promise<OrderCreateResponse> {
  const { data } = await api.post<OrderCreateResponse>(`/orders/${orderId}/retry-payment`);
  return data;
}

export async function getOrderByNumberApi(
  orderNumber: string,
  email?: string,
  token?: string | null,
): Promise<OrderOut> {
  const config = token ? withAuth(token) : {};
  const { data } = await api.get<OrderOut>(`/orders/${encodeURIComponent(orderNumber)}`, {
    ...config,
    params: email ? { email } : undefined,
  });
  return data;
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const LAST_ORDER_STORAGE_KEY = "fsociety.last-confirmed-order";

export function cacheConfirmedOrder(order: OrderOut): void {
  try {
    window.sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch {
    // Session storage unavailable.
  }
}

export function readCachedConfirmedOrder(orderNumber: string): OrderOut | null {
  try {
    const raw = window.sessionStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrderOut;
    return parsed.order_number === orderNumber ? parsed : null;
  } catch {
    return null;
  }
}
