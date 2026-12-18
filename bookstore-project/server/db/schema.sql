-- Bookstore schema. Safe to run more than once (npm run db:migrate):
-- creates missing tables, adds missing columns, and upgrades the older tables in place.
-- It never drops a table or deletes rows.

-- ---------- users ----------
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,           -- bcrypt hash
  role          VARCHAR(20)  NOT NULL DEFAULT 'customer'
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at    TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE users ADD COLUMN IF NOT EXISTS address       JSONB;                  -- saved delivery address
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0; -- bump to log out all devices

-- Roles are 'admin' or 'customer'. Drop any older CHECK on role, then normalise.
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
           WHERE conrelid = 'users'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE users DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
UPDATE users SET role = 'customer' WHERE role IS DISTINCT FROM 'admin';
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'customer';
DO $$ BEGIN
  ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'customer'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
UPDATE users SET email = lower(trim(email)) WHERE email <> lower(trim(email));

-- ---------- books ----------
CREATE TABLE IF NOT EXISTS books (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(200)  NOT NULL,
  author      VARCHAR(150)  NOT NULL,
  description TEXT,
  price       NUMERIC(10,2) NOT NULL CHECK (price > 0),
  stock       INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category    VARCHAR(100),
  image_url   TEXT
);
ALTER TABLE books ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE books ADD COLUMN IF NOT EXISTS publisher      VARCHAR(150);
ALTER TABLE books ADD COLUMN IF NOT EXISTS pages          INTEGER;
ALTER TABLE books ADD COLUMN IF NOT EXISTS language       VARCHAR(50);
ALTER TABLE books ADD COLUMN IF NOT EXISTS published_year INTEGER;
-- Original price (MRP). When it is above price, the shop shows it crossed out with the % off.
ALTER TABLE books ADD COLUMN IF NOT EXISTS mrp            NUMERIC(10,2) CHECK (mrp > 0);
CREATE INDEX IF NOT EXISTS books_category_idx   ON books (category);
CREATE INDEX IF NOT EXISTS books_created_at_idx ON books (created_at DESC);

-- ---------- contact form messages ----------
CREATE TABLE IF NOT EXISTS contact_messages (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100)  NOT NULL,
  email      VARCHAR(255)  NOT NULL,
  phone      VARCHAR(30),
  message    TEXT          NOT NULL,
  created_at TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- ---------- cart ----------
CREATE TABLE IF NOT EXISTS cart (
  id       SERIAL PRIMARY KEY,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id  INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  UNIQUE (user_id, book_id)
);
ALTER TABLE cart ADD COLUMN IF NOT EXISTS added_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- ---------- orders ----------
CREATE TABLE IF NOT EXISTS orders (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
  total_amount NUMERIC(10,2) NOT NULL
);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_at           TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE orders ADD COLUMN IF NOT EXISTS status               VARCHAR(20) NOT NULL DEFAULT 'placed';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal             NUMERIC(10,2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_cost        NUMERIC(10,2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_method      VARCHAR(20);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method       VARCHAR(30);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS note                 VARCHAR(500); -- "Order special instructions" from the cart
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_name        VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_phone       VARCHAR(30);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_address     VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_city        VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_postal_code VARCHAR(20);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at           TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at         TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at         TIMESTAMPTZ;
UPDATE orders SET subtotal = total_amount WHERE subtotal IS NULL;   -- older orders had no delivery charge
UPDATE orders SET shipping_cost = 0 WHERE shipping_cost IS NULL;
DO $$ BEGIN
  ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (status IN ('placed', 'shipped', 'delivered', 'cancelled'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS orders_user_idx    ON orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx  ON orders (status);

-- ---------- order_items ----------
-- Each line keeps a copy of the book's details, so past orders still show correctly
-- after a book is edited or deleted.
CREATE TABLE IF NOT EXISTS order_items (
  id       SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  book_id  INTEGER REFERENCES books(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price    NUMERIC(10,2) NOT NULL
);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS title     VARCHAR(200);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS author    VARCHAR(150);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS category  VARCHAR(100);
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS image_url TEXT;
UPDATE order_items oi
   SET title = b.title, author = b.author, category = b.category, image_url = b.image_url
  FROM books b
 WHERE oi.book_id = b.id AND oi.title IS NULL;

-- Older databases blocked deleting a book that was in an order. With the copies above,
-- the link can simply be cleared instead: recreate that foreign key as ON DELETE SET NULL.
ALTER TABLE order_items ALTER COLUMN book_id DROP NOT NULL;
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT con.conname FROM pg_constraint con
           JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = ANY (con.conkey)
           WHERE con.conrelid = 'order_items'::regclass AND con.contype = 'f' AND a.attname = 'book_id'
             AND con.confdeltype <> 'n'
  LOOP
    EXECUTE format('ALTER TABLE order_items DROP CONSTRAINT %I', c.conname);
    ALTER TABLE order_items ADD CONSTRAINT order_items_book_id_fkey
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE SET NULL;
  END LOOP;
END $$;
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

-- ---------- password_resets ----------
CREATE TABLE IF NOT EXISTS password_resets (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,   -- sha256 of the emailed token; the token itself is never stored
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS password_resets_user_idx ON password_resets (user_id);

-- Same for cart: deleting a book should simply remove it from carts.
DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT con.conname FROM pg_constraint con
           JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = ANY (con.conkey)
           WHERE con.conrelid = 'cart'::regclass AND con.contype = 'f' AND a.attname = 'book_id'
             AND con.confdeltype <> 'c'
  LOOP
    EXECUTE format('ALTER TABLE cart DROP CONSTRAINT %I', c.conname);
    ALTER TABLE cart ADD CONSTRAINT cart_book_id_fkey
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE;
  END LOOP;
END $$;

-- ---------- payments (Stripe) ----------
-- Card orders start as 'pending_payment' (stock held) until Stripe confirms the payment.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status        VARCHAR(20) NOT NULL DEFAULT 'unpaid';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS stripe_session_id     VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS stripe_payment_intent VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at               TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS refunded_at           TIMESTAMPTZ;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending_payment', 'placed', 'shipped', 'delivered', 'cancelled'));
DO $$ BEGIN
  ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('unpaid', 'paid', 'refunded'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS orders_stripe_session_idx ON orders (stripe_session_id) WHERE stripe_session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS orders_pending_idx ON orders (created_at) WHERE status = 'pending_payment';
