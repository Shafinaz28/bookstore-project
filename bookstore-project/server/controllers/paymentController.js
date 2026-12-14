const pool = require("../config/db");
const payments = require("../services/payments");

// POST /api/payments/webhook  (called by Stripe, not the browser)
// Checks Stripe's signature on the raw body, then updates the order. Answers 2xx once handled
// so Stripe doesn't resend; a 500 makes Stripe retry later.
const webhook = async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!payments.stripe || !secret) return res.status(503).json({ message: "Stripe webhooks are not configured" });

  let event;
  try {
    event = payments.stripe.webhooks.constructEvent(req.body, req.get("stripe-signature"), secret);
  } catch (err) {
    return res.status(400).json({ message: `Webhook signature check failed: ${err.message}` });
  }

  const session = event.data.object;
  const orderId = Number(session.metadata?.orderId);
  if (!orderId) return res.json({ received: true, ignored: "no order id" });

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      if (session.payment_status !== "paid") break; // e.g. a bank transfer still processing
      const { rows: [order] } = await pool.query("SELECT * FROM orders WHERE id = $1", [orderId]);
      if (!order) break;
      if (order.status === "pending_payment") await payments.markPaid(pool, order, session);
      else await payments.refundLatePayment(order, session);
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed":
      try {
        await payments.settlePendingOrder(orderId, { returnItemsToCart: true });
      } catch (err) {
        if (err.status !== 404) throw err; // unknown order: nothing to do
      }
      break;
    default:
      break; // other events aren't used
  }
  res.json({ received: true });
};

// GET /api/payments/config → { cardPayments }  Lets the checkout page hide "Pay now by card"
// when this server has no Stripe key.
const config = (req, res) => {
  res.json({ cardPayments: Boolean(payments.stripe), currency: (process.env.STRIPE_CURRENCY || "inr").toLowerCase() });
};

module.exports = { webhook, config };
