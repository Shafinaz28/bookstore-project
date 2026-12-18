// Turn database rows into the JSON the React app uses.
// pg returns NUMERIC columns as strings, so prices are converted to numbers here.

const num = (v) => (v == null ? v : Number(v));

const toUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  role: row.role === "admin" ? "admin" : "customer",
  createdAt: row.created_at,
  address: row.address || null,
});

const toBook = (row) => ({ ...row, price: num(row.price), mrp: num(row.mrp) });

const toCartItem = (row) => ({
  id: row.id,
  book_id: row.book_id,
  quantity: row.quantity,
  title: row.title,
  author: row.author,
  category: row.category,
  image_url: row.image_url,
  price: num(row.price),
  mrp: num(row.mrp),
  stock: row.stock,
  language: row.language,
  published_year: row.published_year,
});

const toOrder = (row, items = [], customer) => ({
  id: row.id,
  userId: row.user_id,
  status: row.status,
  subtotal: num(row.subtotal),
  shippingCost: num(row.shipping_cost),
  total: num(row.total_amount),
  shippingMethod: row.shipping_method,
  paymentMethod: row.payment_method,
  note: row.note || null,
  shipping: row.shipping_name
    ? { name: row.shipping_name, phone: row.shipping_phone, address: row.shipping_address, city: row.shipping_city, postalCode: row.shipping_postal_code }
    : null,
  createdAt: row.created_at,
  shippedAt: row.shipped_at,
  deliveredAt: row.delivered_at,
  cancelledAt: row.cancelled_at,
  paymentStatus: row.payment_status,
  paidAt: row.paid_at,
  refundedAt: row.refunded_at,
  items: items.map((i) => ({
    bookId: i.book_id, title: i.title, author: i.author, category: i.category,
    image_url: i.image_url, price: num(i.price), quantity: i.quantity,
  })),
  ...(customer !== undefined && { customer }),
});

module.exports = { toUser, toBook, toCartItem, toOrder };
