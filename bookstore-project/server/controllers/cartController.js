const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const { toCartItem } = require("../utils/serialize");

const ITEM_SQL = `
  SELECT c.id, c.book_id, c.quantity, b.title, b.author, b.category, b.image_url, b.price, b.mrp, b.stock, b.language, b.published_year
    FROM cart c JOIN books b ON b.id = c.book_id`;

const stockMessage = (book, inCart = 0) =>
  book.stock <= 0
    ? `"${book.title}" is sold out.`
    : `Only ${book.stock} ${book.stock === 1 ? "copy" : "copies"} of "${book.title}" in stock${inCart ? ` (you have ${inCart} in your cart)` : ""}.`;

const loadItem = async (id) => (await pool.query(`${ITEM_SQL} WHERE c.id = $1`, [id])).rows[0];

// GET /api/cart → { items }
const getCart = async (req, res) => {
  const { rows } = await pool.query(`${ITEM_SQL} WHERE c.user_id = $1 ORDER BY c.added_at, c.id`, [req.user.id]);
  res.json({ items: rows.map(toCartItem) });
};

// POST /api/cart { bookId, quantity } → { item }. Adding a book that's already in the cart raises its quantity.
const addToCart = async (req, res) => {
  const { bookId, quantity } = req.body;
  const id = await pool.transaction(async (client) => {
    const { rows: [book] } = await client.query("SELECT id, title, stock FROM books WHERE id = $1", [bookId]);
    if (!book) throw new HttpError(404, "This book no longer exists.");
    const { rows: [existing] } = await client.query(
      "SELECT id, quantity FROM cart WHERE user_id = $1 AND book_id = $2 FOR UPDATE", [req.user.id, bookId]);
    const newQuantity = (existing?.quantity || 0) + quantity;
    if (newQuantity > book.stock) throw new HttpError(409, stockMessage(book, existing?.quantity));

    const { rows: [row] } = await client.query(
      `INSERT INTO cart (user_id, book_id, quantity) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, book_id) DO UPDATE SET quantity = $3 RETURNING id`,
      [req.user.id, bookId, newQuantity],
    );
    return row.id;
  });
  res.status(201).json({ item: toCartItem(await loadItem(id)) });
};

const ownItem = async (req) => {
  const { rows: [item] } = await pool.query(`${ITEM_SQL} WHERE c.id = $1 AND c.user_id = $2`, [Number(req.params.id) || 0, req.user.id]);
  if (!item) throw new HttpError(404, "This item is no longer in your cart.");
  return item;
};

// PATCH /api/cart/:id { quantity } → { item }
const updateCartItem = async (req, res) => {
  const item = await ownItem(req);
  if (req.body.quantity > item.stock) throw new HttpError(409, stockMessage(item));
  await pool.query("UPDATE cart SET quantity = $1 WHERE id = $2", [req.body.quantity, item.id]);
  res.json({ item: toCartItem({ ...item, quantity: req.body.quantity }) });
};

// DELETE /api/cart/:id → 204
const removeCartItem = async (req, res) => {
  const item = await ownItem(req);
  await pool.query("DELETE FROM cart WHERE id = $1", [item.id]);
  res.status(204).end();
};

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, stockMessage };
