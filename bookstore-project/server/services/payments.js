const pool = require("../config/db");
const stripe = require("../config/stripe");
const HttpError = require("../utils/httpError");
const { SHIPPING_LABELS } = require("../utils/pricing");
const { restoreStock } = require("./orders");

const CURRENCY = (process.env.STRIPE_CURRENCY || "inr").toLowerCase();
const PAY_WINDOW_MINUTES = 31; // Stripe's minimum session life is 30 minutes
const cents = (n) => Math.round(Number(n) * 100);
const clientUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim();

const requireStripe = () => {
  if (!stripe) throw new HttpError(400, "Card payments aren't set up on this shop. Please choose another payment method.");
  return stripe;
};

// Stripe Checkout page for a pending order. The customer pays there, so card details never reach this server.
async function createCheckoutSession({ orderId, user, lines, shippingMethod, shippingCost }) {
  return requireStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: String(orderId),
    metadata: { orderId: String(orderId) },
    line_items: lines.map((l) => ({
      quantity: l.quantity,
      price_data: { currency: CURRENCY, unit_amount: cents(l.price), product_data: { name: l.title, description: `by ${l.author}` } },
    })),
    shipping_options: [{
      shipping_rate_data: {
        type: "fixed_amount",
        display_name: SHIPPING_LABELS[shippingMethod],
        fixed_amount: { amount: cents(shippingCost), currency: CURRENCY },
      },
    }],
    success_url: `${clientUrl()}/orders/${orderId}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl()}/checkout?cancelled_order=${orderId}`,
    expires_at: Math.floor(Date.now() / 1000) + PAY_WINDOW_MINUTES * 60,
  }, { idempotencyKey: `checkout-order-${orderId}` });
}

// Put an order's books back in the customer's cart (after a payment is abandoned).
async function returnToCart(client, orderId, userId) {
  await client.query(
    `INSERT INTO cart (user_id, book_id, quantity)
     SELECT $2, oi.book_id, oi.quantity FROM order_items oi JOIN books b ON b.id = oi.book_id WHERE oi.order_id = $1
     ON CONFLICT (user_id, book_id) DO UPDATE SET quantity = cart.quantity + EXCLUDED.quantity`,
    [orderId, userId],
  );
}

// Mark a pending order paid, after checking the session really is this order's, fully paid, for the right amount.
// Safe to call twice (webhook + success page): only a pending order changes.
async function markPaid(db, order, session) {
  const ok = session.payment_status === "paid"
    && session.metadata?.orderId === String(order.id)
    && session.amount_total === cents(order.total_amount)
    && session.currency === CURRENCY;
  if (!ok) {
    console.error(`Stripe session ${session.id} does not match order #${order.id}; not marking it paid.`);
    return false;
  }
  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  const { rowCount } = await db.query(
    `UPDATE orders SET status = 'placed', payment_status = 'paid', paid_at = now(), stripe_payment_intent = $2
      WHERE id = $1 AND status = 'pending_payment'`,
    [order.id, paymentIntent || null],
  );
  return rowCount > 0;
}

// Settle a pending card order: paid → placed; otherwise close the Stripe session and cancel,
// putting the stock back (and, if asked, the books back in the cart).
// Returns "paid", "cancelled", or null if the order wasn't pending.
async function settlePendingOrder(orderId, { returnItemsToCart = false, userId } = {}) {
  return pool.transaction(async (client) => {
    const { rows: [order] } = await client.query(
      `SELECT * FROM orders WHERE id = $1 ${userId ? "AND user_id = $2" : ""} FOR UPDATE`,
      userId ? [orderId, userId] : [orderId],
    );
    if (!order) throw new HttpError(404, "Order not found.");
    if (order.status !== "pending_payment") return null;

    let refunded = false;
    if (order.stripe_session_id && stripe) {
      const session = await stripe.checkout.sessions.retrieve(order.stripe_session_id);
      if (session.status === "complete" && session.payment_status === "paid") {
        if (await markPaid(client, order, session)) return "paid";
        // Paid, but not what this order needed (wrong amount or currency): give it back and cancel.
        refunded = await refundSession(session, order.id);
      }
      if (session.status === "open") {
        try {
          await stripe.checkout.sessions.expire(session.id);
        } catch (err) {
          // It may have just been paid: check once more rather than cancel a paid order.
          const again = await stripe.checkout.sessions.retrieve(session.id);
          if (again.payment_status === "paid") {
            if (await markPaid(client, order, again)) return "paid";
            refunded = await refundSession(again, order.id);
          }
          if (again.status === "open") throw err;
        }
      }
    }
    await client.query(
      `UPDATE orders SET status = 'cancelled', cancelled_at = now()
         ${refunded ? ", payment_status = 'refunded', refunded_at = now()" : ""} WHERE id = $1`, [order.id]);
    await restoreStock(client, order.id);
    if (returnItemsToCart && order.user_id) await returnToCart(client, order.id, order.user_id);
    return "cancelled";
  });
}

const paymentIntentOf = (session) => (typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id);

// Refund whatever a Checkout session collected. Returns true if a refund was made.
async function refundSession(session, orderId) {
  const paymentIntent = paymentIntentOf(session);
  if (!paymentIntent) return false;
  await requireStripe().refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `session-refund-${session.id}` });
  console.warn(`Order #${orderId}: refunded a payment that didn't match the order (session ${session.id}).`);
  return true;
}

// Refund a paid order in full (used when a paid order is cancelled). Returns true if refunded.
async function refundIfPaid(order) {
  if (order.payment_status !== "paid") return false;
  if (!order.stripe_payment_intent) throw new HttpError(409, "This order was paid but has no Stripe payment to refund.");
  await requireStripe().refunds.create({ payment_intent: order.stripe_payment_intent }, { idempotencyKey: `refund-order-${order.id}` });
  return true;
}

// A payment that completed for an order already cancelled (it was cancelled in the moment the Stripe
// page was being opened): give the money back and record it on the order.
async function refundLatePayment(order, session) {
  if (order.status !== "cancelled" || order.payment_status !== "unpaid" || session.payment_status !== "paid") return false;
  if (session.metadata?.orderId !== String(order.id)) return false;
  const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!paymentIntent) return false;
  await requireStripe().refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `late-refund-order-${order.id}` });
  await pool.query(
    "UPDATE orders SET payment_status = 'refunded', paid_at = now(), refunded_at = now(), stripe_payment_intent = $2 WHERE id = $1",
    [order.id, paymentIntent],
  );
  console.warn(`Order #${order.id} was paid after it was cancelled; the payment was refunded.`);
  return true;
}

// Customers who close the Stripe page without paying, with no webhook to tell us: every few minutes,
// settle card orders older than the payment window.
async function sweepStalePayments() {
  if (!stripe) return;
  const { rows } = await pool.query(
    `SELECT id FROM orders WHERE status = 'pending_payment' AND created_at < now() - make_interval(mins => $1)`,
    [PAY_WINDOW_MINUTES + 1],
  );
  for (const { id } of rows) {
    try {
      const result = await settlePendingOrder(id, { returnItemsToCart: true });
      if (result) console.log(`Pending card order #${id}: ${result}`);
    } catch (err) {
      console.error(`Could not settle pending order #${id}:`, err.message);
    }
  }
}

module.exports = {
  stripe, requireStripe, createCheckoutSession, markPaid, settlePendingOrder, refundIfPaid, refundLatePayment, returnToCart, sweepStalePayments,
};
