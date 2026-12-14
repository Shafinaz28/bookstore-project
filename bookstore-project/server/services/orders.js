const { toOrder } = require("../utils/serialize");

// Load orders with their items in two queries.
// where / params filter the orders table (aliased o); withCustomer adds { id, name, email } for admin pages.
async function loadOrders(db, { where = "TRUE", params = [], withCustomer = false, limit } = {}) {
  const { rows: orders } = await db.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o LEFT JOIN users u ON u.id = o.user_id
      WHERE ${where}
      ORDER BY o.created_at DESC, o.id DESC
      ${limit ? `LIMIT ${Number(limit)}` : ""}`,
    params,
  );
  if (orders.length === 0) return [];

  const { rows: items } = await db.query(
    "SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id",
    [orders.map((o) => o.id)],
  );
  const byOrder = {};
  items.forEach((i) => (byOrder[i.order_id] ||= []).push(i));

  return orders.map((o) => toOrder(
    o,
    byOrder[o.id] || [],
    withCustomer ? { id: o.user_id, name: o.customer_name || "Deleted user", email: o.customer_email || "" } : undefined,
  ));
}

// Put a cancelled order's books back in stock. Books deleted since are skipped (book_id is NULL).
async function restoreStock(client, orderId) {
  await client.query(
    `UPDATE books b SET stock = b.stock + oi.quantity
       FROM order_items oi
      WHERE oi.order_id = $1 AND oi.book_id = b.id`,
    [orderId],
  );
}

module.exports = { loadOrders, restoreStock };
