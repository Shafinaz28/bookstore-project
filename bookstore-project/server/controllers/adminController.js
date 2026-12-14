const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const { NEXT_STATUS } = require("../utils/pricing");
const { loadOrders, restoreStock } = require("../services/orders");
const payments = require("../services/payments");
const { toBook, toUser } = require("../utils/serialize");

const LABEL = { pending_payment: "waiting for payment", placed: "placed", shipped: "shipped", delivered: "delivered", cancelled: "cancelled" };

// GET /api/admin/orders → { orders } (all, newest first, with customer)
const getOrders = async (req, res) => {
  res.json({ orders: await loadOrders(pool, { withCustomer: true }) });
};

// GET /api/admin/orders/:id → { order }
const getOrder = async (req, res) => {
  const [order] = await loadOrders(pool, { where: "o.id = $1", params: [Number(req.params.id) || 0], withCustomer: true });
  if (!order) throw new HttpError(404, "Order not found.");
  res.json({ order });
};

// PATCH /api/admin/orders/:id/status { status } → { order }
// placed → shipped → delivered, or placed / pending_payment → cancelled (books go back in stock; paid orders are refunded).
const updateOrderStatus = async (req, res) => {
  const id = Number(req.params.id) || 0;
  const { status } = req.body;
  const { rows: [current] } = await pool.query("SELECT status FROM orders WHERE id = $1", [id]);
  if (!current) throw new HttpError(404, "Order not found.");

  // An unpaid card order: close its Stripe session and cancel (or find it was just paid).
  if (current.status === "pending_payment" && status === "cancelled") {
    const result = await payments.settlePendingOrder(id);
    if (result === "paid") throw new HttpError(409, `Order #${id} was just paid, so it was not cancelled.`);
  } else {
    await pool.transaction(async (client) => {
      const { rows: [order] } = await client.query("SELECT * FROM orders WHERE id = $1 FOR UPDATE", [id]);
      if (!NEXT_STATUS[order.status]?.includes(status)) {
        throw new HttpError(409, `Order #${id} is ${LABEL[order.status]}; it can't be marked ${LABEL[status]}.`);
      }
      // Cancelling a paid card order refunds it in full through Stripe.
      const refunded = status === "cancelled" && (await payments.refundIfPaid(order));
      // status is one of shipped / delivered / cancelled (checked by the schema), so the column name is safe.
      await client.query(
        `UPDATE orders SET status = $1, ${status}_at = now()
           ${refunded ? ", payment_status = 'refunded', refunded_at = now()" : ""} WHERE id = $2`, [status, id]);
      if (status === "cancelled") await restoreStock(client, id);
    });
  }
  const [order] = await loadOrders(pool, { where: "o.id = $1", params: [id], withCustomer: true });
  res.json({ order });
};

// GET /api/admin/users → { users } (no password hashes)
const getUsers = async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM users ORDER BY created_at, id");
  res.json({ users: rows.map(toUser) });
};

// PATCH /api/admin/users/:id/role { role } → { user }
const updateUserRole = async (req, res) => {
  const id = Number(req.params.id) || 0;
  if (id === req.user.id) throw new HttpError(400, "You can't change your own role.");
  const { rows } = await pool.query("UPDATE users SET role = $1 WHERE id = $2 RETURNING *", [req.body.role, id]);
  if (!rows[0]) throw new HttpError(404, "User not found.");
  res.json({ user: toUser(rows[0]) });
};

// GET /api/admin/books → { books } (the whole catalogue, A–Z)
const getBooks = async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM books ORDER BY title, id");
  res.json({ books: rows.map(toBook) });
};

module.exports = { getOrders, getOrder, updateOrderStatus, getUsers, updateUserRole, getBooks };
