// Delivery prices and order rules. The server works out totals itself and never trusts prices sent by the browser.
// Keep in step with client/src/features/orders/pricing.js, which shows the same prices at checkout.

const FREE_SHIPPING_FROM = 499; // ₹

const SHIPPING_METHODS = {
  standard: (subtotal) => (subtotal >= FREE_SHIPPING_FROM ? 0 : 49),
  express: () => 99,
};

// "card" = pay now with Stripe Checkout; the others are paid to the courier.
const PAYMENT_METHODS = ["card", "cod", "card_on_delivery"];

const SHIPPING_LABELS = { standard: "Standard delivery", express: "Express delivery" };

// Which status an order may move to next. Delivered and cancelled are final.
// pending_payment (card order not paid yet) can only be cancelled; Stripe moves it to placed.
const NEXT_STATUS = {
  pending_payment: ["cancelled"],
  placed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const round = (n) => Math.round(n * 100) / 100;

function orderTotals(subtotal, method) {
  const shipping = round(SHIPPING_METHODS[method](subtotal));
  return { subtotal: round(subtotal), shipping, total: round(subtotal + shipping) };
}

module.exports = { SHIPPING_METHODS, SHIPPING_LABELS, PAYMENT_METHODS, NEXT_STATUS, orderTotals };
