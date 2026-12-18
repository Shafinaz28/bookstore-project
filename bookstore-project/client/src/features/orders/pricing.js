// Delivery and payment options, shared by the checkout page and the placeOrder thunk.
export const FREE_SHIPPING_FROM = 499; // ₹, same as server/utils/pricing.js

export const SHIPPING_METHODS = {
  standard: { label: "Standard delivery", days: [3, 5], cost: (subtotal) => (subtotal >= FREE_SHIPPING_FROM ? 0 : 49) },
  express: { label: "Express delivery", days: [1, 2], cost: () => 99 },
};

// How each payment method is described on an order.
export const PAYMENT_METHODS = {
  card: "Card (paid online)",
  cod: "Cash on delivery",
  card_on_delivery: "Card on delivery",
};

// The choices on the checkout page. "card" is only offered when the server has Stripe set up.
export const CHECKOUT_PAYMENT_OPTIONS = {
  card: { title: "Pay now by card", detail: "You'll pay on Stripe's secure page. We never see your card number." },
  cod: { title: "Cash on delivery", detail: "Pay the courier in cash when your books arrive." },
  card_on_delivery: { title: "Card on delivery", detail: "Pay by card to the courier on delivery." },
};

// A card order is "pending_payment" until Stripe confirms it, then "placed".
export const ORDER_STATUS = {
  pending_payment: { label: "Awaiting payment", className: "bg-orange-100 text-orange-800" },
  placed: { label: "Placed", className: "bg-blue-100 text-blue-800" },
  shipped: { label: "Shipped", className: "bg-amber-100 text-amber-800" },
  delivered: { label: "Delivered", className: "bg-green-100 text-green-800" },
  cancelled: { label: "Cancelled", className: "bg-slate-200 text-slate-600" },
};

// Which status an order can move to next. Delivered and cancelled are final.
export const NEXT_STATUS = {
  pending_payment: ["cancelled"],
  placed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

// Orders that count as sales: not cancelled, and not still waiting for a card payment.
export const isSale = (order) => order.status !== "cancelled" && order.status !== "pending_payment";

const round = (n) => Math.round(n * 100) / 100;

export function orderTotals(subtotal, shippingMethod) {
  const method = SHIPPING_METHODS[shippingMethod] || SHIPPING_METHODS.standard;
  const shipping = round(method.cost(subtotal));
  return { subtotal: round(subtotal), shipping, total: round(subtotal + shipping) };
}

// "Mon 21 Dec – Wed 23 Dec", counted from the order date.
export function deliveryWindow(fromIso, shippingMethod) {
  const method = SHIPPING_METHODS[shippingMethod] || SHIPPING_METHODS.standard;
  const fmt = (days) => {
    const d = new Date(fromIso);
    d.setDate(d.getDate() + days);
    return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  };
  return `${fmt(method.days[0])} – ${fmt(method.days[1])}`;
}
