const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const { orderTotals } = require("../utils/pricing");
const { loadOrders, restoreStock } = require("../services/orders");
const payments = require("../services/payments");
const { stockMessage } = require("./cartController");

const loadOne = async (id) => (await loadOrders(pool, { where: "o.id = $1", params: [id] }))[0];

// POST /api/orders { shipping, shippingMethod, paymentMethod } → 201 { order, checkoutUrl? }
// One transaction: lock the books, re-check stock, save the order with a copy of each line,
// lower stock, empty the cart, and remember the address.
// Card orders start as "pending_payment" and come back with a Stripe Checkout URL to send the customer to.
const placeOrder = async (req, res) => {
  const { shipping, shippingMethod, paymentMethod, note } = req.body;
  const userId = req.user.id;
  const payByCard = paymentMethod === "card";
  if (payByCard) payments.requireStripe();

  const { orderId, lines, shippingCost } = await pool.transaction(async (client) => {
    // FOR UPDATE stops two checkouts from selling the same last copy. Locking in book order avoids deadlocks.
    const { rows: lines } = await client.query(
      `SELECT c.quantity, b.id AS book_id, b.title, b.author, b.category, b.image_url, b.price, b.stock
         FROM cart c JOIN books b ON b.id = c.book_id
        WHERE c.user_id = $1
        ORDER BY b.id
          FOR UPDATE OF b`,
      [userId],
    );
    if (lines.length === 0) throw new HttpError(400, "Your cart is empty.");
    const short = lines.find((l) => l.quantity > l.stock);
    if (short) throw new HttpError(409, stockMessage(short, short.quantity));

    const { subtotal, shipping: shippingCost, total } = orderTotals(
      lines.reduce((s, l) => s + Number(l.price) * l.quantity, 0), shippingMethod);

    const { rows: [order] } = await client.query(
      `INSERT INTO orders (user_id, status, subtotal, shipping_cost, total_amount, shipping_method, payment_method,
                           shipping_name, shipping_phone, shipping_address, shipping_city, shipping_postal_code, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
      [userId, payByCard ? "pending_payment" : "placed", subtotal, shippingCost, total, shippingMethod, paymentMethod,
       shipping.name, shipping.phone, shipping.address, shipping.city, shipping.postalCode, note],
    );

    for (const l of lines) {
      await client.query(
        `INSERT INTO order_items (order_id, book_id, quantity, price, title, author, category, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [order.id, l.book_id, l.quantity, l.price, l.title, l.author, l.category, l.image_url],
      );
      await client.query("UPDATE books SET stock = stock - $1 WHERE id = $2", [l.quantity, l.book_id]);
    }
    await client.query("DELETE FROM cart WHERE user_id = $1", [userId]);
    await client.query("UPDATE users SET address = $1 WHERE id = $2", [shipping, userId]);
    return { orderId: order.id, lines, shippingCost };
  });

  if (!payByCard) return res.status(201).json({ order: await loadOne(orderId) });

  // Card: open a Stripe Checkout session. If Stripe fails, undo the order so the stock and cart come back.
  let session;
  try {
    session = await payments.createCheckoutSession({ orderId, user: req.user, lines, shippingMethod, shippingCost });
  } catch (err) {
    console.error(`Stripe checkout for order #${orderId} failed:`, err.message);
    await pool.transaction(async (client) => {
      await client.query("UPDATE orders SET status = 'cancelled', cancelled_at = now() WHERE id = $1", [orderId]);
      await restoreStock(client, orderId);
      await payments.returnToCart(client, orderId, userId);
    });
    throw new HttpError(502, "Could not start the card payment. Your cart is unchanged; please try again.");
  }
  await pool.query("UPDATE orders SET stripe_session_id = $1 WHERE id = $2", [session.id, orderId]);
  res.status(201).json({ order: await loadOne(orderId), checkoutUrl: session.url });
};

const ownOrderId = async (req) => {
  const id = Number(req.params.id) || 0;
  const { rows } = await pool.query("SELECT id, status, stripe_session_id FROM orders WHERE id = $1 AND user_id = $2", [id, req.user.id]);
  if (!rows[0]) throw new HttpError(404, "Order not found.");
  return rows[0];
};

// GET /api/orders → { orders } (yours, newest first)
const getMyOrders = async (req, res) => {
  res.json({ orders: await loadOrders(pool, { where: "o.user_id = $1", params: [req.user.id] }) });
};

// GET /api/orders/:id → { order }. Someone else's order looks the same as a missing one.
const getMyOrder = async (req, res) => {
  const [order] = await loadOrders(pool, { where: "o.id = $1 AND o.user_id = $2", params: [Number(req.params.id) || 0, req.user.id] });
  if (!order) throw new HttpError(404, "Order not found.");
  res.json({ order });
};

// POST /api/orders/:id/cancel → { order }
// placed: cancel, refund if paid by card, restock.  pending_payment: close the Stripe session, cancel, restock.
const cancelMyOrder = async (req, res) => {
  const { id, status } = await ownOrderId(req);
  if (status === "pending_payment") {
    const result = await payments.settlePendingOrder(id, { userId: req.user.id });
    if (result === "paid") throw new HttpError(409, "This order was just paid, so it was not cancelled. You can cancel it now if you still want to.");
    return res.json({ order: await loadOne(id) });
  }
  await pool.transaction(async (client) => {
    const { rows: [order] } = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [id]);
    if (order.status !== "placed") throw new HttpError(409, "This order can no longer be cancelled.");
    const refunded = await payments.refundIfPaid(order);
    await client.query(
      `UPDATE orders SET status = 'cancelled', cancelled_at = now()
         ${refunded ? ", payment_status = 'refunded', refunded_at = now()" : ""} WHERE id = $1`, [id]);
    await restoreStock(client, id);
  });
  res.json({ order: await loadOne(id) });
};

// POST /api/orders/:id/pay → { url }  Resume paying for a pending card order.
const resumePayment = async (req, res) => {
  const order = await ownOrderId(req);
  if (order.status !== "pending_payment") throw new HttpError(409, "This order doesn't need paying.");
  const session = await payments.requireStripe().checkout.sessions.retrieve(order.stripe_session_id);
  if (session.status === "open") return res.json({ url: session.url });

  const result = await payments.settlePendingOrder(order.id, { userId: req.user.id, returnItemsToCart: true });
  if (result === "paid") return res.json({ order: await loadOne(order.id) });
  throw new HttpError(409, "The payment window closed, so the order was cancelled and its books are back in your cart.");
};

// POST /api/orders/:id/confirm-payment → { order }
// The success page calls this, so the order shows as paid even before (or without) the webhook.
const confirmPayment = async (req, res) => {
  const order = await ownOrderId(req);
  if (order.status === "pending_payment" && order.stripe_session_id) {
    const session = await payments.requireStripe().checkout.sessions.retrieve(order.stripe_session_id);
    if (session.payment_status === "paid") {
      const { rows: [full] } = await pool.query("SELECT * FROM orders WHERE id = $1", [order.id]);
      await payments.markPaid(pool, full, session);
    }
  }
  res.json({ order: await loadOne(order.id) });
};

// POST /api/orders/:id/abandon → { order }
// The customer came back from Stripe without paying: cancel, restock, and put the books back in the cart.
const abandonPayment = async (req, res) => {
  const order = await ownOrderId(req);
  if (order.status === "pending_payment") {
    await payments.settlePendingOrder(order.id, { userId: req.user.id, returnItemsToCart: true });
  }
  res.json({ order: await loadOne(order.id) });
};

module.exports = { placeOrder, getMyOrders, getMyOrder, cancelMyOrder, resumePayment, confirmPayment, abandonPayment };
