interface ValidationIssue {
  loc?: unknown[];
  msg?: unknown;
}

const FIELD_LABELS: Record<string, string> = {
  customer_email: "Contact email",
  recipient_name: "Recipient name",
  phone_number: "Mobile number",
  address_line_1: "Street address",
  address_line_2: "Landmark / apt",
  city: "City",
  state_or_region: "State / region",
  postal_code: "PIN code",
  country: "Country",
  promo_code: "Promo code",
  payment_method: "Payment method",
  items: "Bag items",
};

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  const axiosLike = err as {
    response?: {
      status?: number;
      data?: unknown;
    };
  };

  const response = axiosLike?.response;
  if (!response) {
    return "Could not reach the checkout server. Check your connection and try again — your bag is saved.";
  }

  const data = response.data as { detail?: unknown } | string | undefined;
  if (data && typeof data === "object") {
    const detail = data.detail;
    if (typeof detail === "string" && detail.trim()) {
      return detail.trim();
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const messages = detail
        .map((issue) => {
          const item = issue as ValidationIssue;
          const rawMsg =
            typeof item?.msg === "string"
              ? item.msg.replace(/^Value error,\s*/i, "").trim()
              : "";
          if (!rawMsg) return null;
          const loc = Array.isArray(item.loc)
            ? item.loc.filter((part) => part !== "body")
            : [];
          const fieldKey = loc.length > 0 ? String(loc[loc.length - 1]) : "";
          const label = FIELD_LABELS[fieldKey];
          return label ? `${label}: ${rawMsg}` : rawMsg;
        })
        .filter((msg): msg is string => Boolean(msg));
      if (messages.length > 0) {
        return messages[0];
      }
    }
  }

  if (typeof response.status === "number" && response.status >= 500) {
    return `Checkout service returned HTTP ${response.status}. Your bag and form details are preserved — please retry in a moment.`;
  }

  return fallback;
}
