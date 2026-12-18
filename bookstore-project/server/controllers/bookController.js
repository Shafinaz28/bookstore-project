const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const { toBook } = require("../utils/serialize");

const SORTS = {
  newest: "created_at DESC, id DESC",
  oldest: "created_at ASC, id ASC",
  price_asc: "price ASC, id",
  price_desc: "price DESC, id",
  title: "title ASC, id",
  // copies sold in orders that count as sales (not cancelled, not awaiting card payment)
  best_selling: `(SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id
     WHERE oi.book_id = books.id AND o.status NOT IN ('cancelled', 'pending_payment')) DESC, id`,
};
const COLUMNS = ["title", "author", "description", "price", "mrp", "stock", "category", "image_url", "publisher", "pages", "language", "published_year"];

const findBook = async (id) => {
  const bookId = Number(id);
  if (!Number.isInteger(bookId) || bookId < 1) throw new HttpError(404, "Book not found");
  const { rows } = await pool.query("SELECT * FROM books WHERE id = $1", [bookId]);
  if (!rows[0]) throw new HttpError(404, "Book not found");
  return rows[0];
};

// GET /api/books?search=&category=&publisher=&minPrice=&maxPrice=&inStock=&sort=&page=&limit=
// → { books, pagination: { page, limit, total, totalPages } }
const getBooks = async (req, res) => {
  const { search, category, publisher, minPrice, maxPrice, inStock, sort, page, limit } = req.valid;
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) throw new HttpError(400, "Minimum price cannot be greater than maximum price");

  const where = [];
  const params = [];
  // add(value, (p) => sql) pushes a parameter and gets its placeholder ($1, $2...)
  const add = (value, sql) => { params.push(value); where.push(sql(`$${params.length}`)); };
  if (search) add(`%${search}%`, (p) => `(title ILIKE ${p} OR author ILIKE ${p})`);
  if (category) add(category, (p) => `lower(category) = lower(${p})`);
  if (publisher) add(publisher, (p) => `lower(publisher) = lower(${p})`);
  if (minPrice != null) add(minPrice, (p) => `price >= ${p}`);
  if (maxPrice != null) add(maxPrice, (p) => `price <= ${p}`);
  if (inStock) where.push("stock > 0");
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const [{ rows: [{ total }] }, { rows }] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM books ${whereSql}`, params),
    pool.query(`SELECT * FROM books ${whereSql} ORDER BY ${SORTS[sort]} LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
  ]);
  res.json({ books: rows.map(toBook), pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
};

// GET /api/books/categories → { categories: [{ name, count }] }
const getCategories = async (req, res) => {
  const { rows } = await pool.query(
    `SELECT category AS name, COUNT(*)::int AS count FROM books
      WHERE category IS NOT NULL AND category <> '' GROUP BY category ORDER BY category`,
  );
  res.json({ categories: rows });
};

// GET /api/books/publishers → { publishers: [{ name, count }] }
const getPublishers = async (req, res) => {
  const { rows } = await pool.query(
    `SELECT publisher AS name, COUNT(*)::int AS count FROM books
      WHERE publisher IS NOT NULL AND publisher <> '' GROUP BY publisher ORDER BY publisher`,
  );
  res.json({ publishers: rows });
};

// GET /api/books/:id → { book }
const getBookById = async (req, res) => res.json({ book: toBook(await findBook(req.params.id)) });

// GET /api/books/:id/related → up to 4 books in the same category, then by the same author
const getRelated = async (req, res) => {
  const book = await findBook(req.params.id);
  const { rows } = await pool.query(
    `SELECT * FROM books
      WHERE id <> $1 AND (lower(category) = lower($2) OR author = $3)
      ORDER BY (lower(category) = lower($2)) DESC, (stock > 0) DESC, created_at DESC
      LIMIT 4`,
    [book.id, book.category || "", book.author],
  );
  res.json({ books: rows.map(toBook) });
};

// ---- admin ----

// POST /api/books → 201 { book }
const createBook = async (req, res) => {
  const values = COLUMNS.map((c) => req.body[c] ?? null);
  const { rows } = await pool.query(
    `INSERT INTO books (${COLUMNS.join(", ")}) VALUES (${COLUMNS.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING *`,
    values,
  );
  res.status(201).json({ book: toBook(rows[0]) });
};

// PATCH /api/books/:id (any fields) and PUT /api/books/:id (all fields) → { book }
const updateBook = async (req, res) => {
  await findBook(req.params.id);
  const fields = COLUMNS.filter((c) => c in req.body);
  if (fields.length === 0) throw new HttpError(400, "Nothing to update");
  const { rows } = await pool.query(
    `UPDATE books SET ${fields.map((c, i) => `${c} = $${i + 1}`).join(", ")} WHERE id = $${fields.length + 1} RETURNING *`,
    [...fields.map((c) => req.body[c]), Number(req.params.id)],
  );
  res.json({ book: toBook(rows[0]) });
};

// DELETE /api/books/:id → 204. Cart lines go with it; past orders keep their copy of the details.
const deleteBook = async (req, res) => {
  await findBook(req.params.id);
  await pool.query("DELETE FROM books WHERE id = $1", [Number(req.params.id)]);
  res.status(204).end();
};

module.exports = { getBooks, getCategories, getPublishers, getBookById, getRelated, createBook, updateBook, deleteBook };
