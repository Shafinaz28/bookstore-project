# BookStore – Project Explanation

An online bookstore. Customers can browse books, filter and sort them, add them to a cart and wishlist, check out, and pay online or on delivery. Admins can manage books, orders, users and contact messages.

The project has two parts:

| Part | Folder | What it is |
|------|--------|------------|
| Frontend (client) | `client/` | A React website that runs in the browser |
| Backend (server) | `server/` | An Express REST API that runs on Node.js |
| Database | Neon (cloud) | PostgreSQL that stores users, books, carts and orders |

```
 Browser (React)  ──HTTP + JSON──►  Express API (Node.js)  ──SQL──►  PostgreSQL (Neon)
       ▲                                  │
       └──── httpOnly login cookie ───────┘           └──► Stripe (card payments)
                                                      └──► SMTP email (password reset, contact form)
```

---

## 1. Tech stack, and why each piece was chosen

### Frontend (`client/`)

| Technology | What it does here | Why I chose it |
|------------|-------------------|----------------|
| **React 19** | Builds the UI from reusable components (`BookTile`, `Header`, `CartDrawer`, ...) | It is the most widely used UI library. Components avoid repeating code, and the page updates automatically when data changes. |
| **Vite 8** | Development server and production build | Starts and reloads almost instantly. Much faster than the old Create React App. |
| **Tailwind CSS 4** | Styling with utility classes. Brand colours are set once in `index.css` (`brand`, `forest`, `cream`, `ink`). | Quick to build a custom design, the design stays consistent, and unused CSS is removed from the build. |
| **Redux Toolkit** | Global state for books, auth, cart, orders and admin (`src/app/store.js`, `src/features/*`) | The cart, the logged-in user and the book lists are needed on many pages. Redux keeps them in one place. `createAsyncThunk` handles loading and error states for API calls. |
| **React Router 7** | Page routes: `/`, `/books/:id`, `/checkout`, `/orders`, `/admin`, ... | Moves between pages without reloading the whole site (a single-page app). |
| **Axios** | HTTP client (`src/api/axios.js`) | One shared setup: the API base URL, sending cookies (`withCredentials`), the CSRF header, and logging the user out automatically when the server answers 401. |
| **lucide-react** | Icons (cart, heart, search, ...) | Lightweight icons that look the same everywhere. |
| **oxlint** | Linter (`npm run lint`) | Very fast. Finds unused variables and common bugs. |
| **localStorage / sessionStorage** | Wishlist, compare list (max 4), grid/list view choice, cart note | These don't need an account, so they are kept in the browser. |

### Backend (`server/`)

| Technology | What it does here | Why I chose it |
|------------|-------------------|----------------|
| **Node.js + Express 5** | The REST API (`app.js`, `routes/`, `controllers/`) | The whole project uses JavaScript. Express is simple and flexible. Version 5 passes errors from async code to the error handler automatically. |
| **PostgreSQL (Neon) + `pg`** | Stores data (`db/schema.sql`, `config/db.js`) | Shop data is relational (users → orders → order items → books). Postgres supports transactions, constraints and row locks, which stop stock and money going wrong. Neon is a free hosted Postgres. |
| **Zod** | Checks every request body and query (`validators/schemas.js`, `middleware/validate.js`) | Bad data is rejected with a clear 400 error before it reaches the database. |
| **Passport (local + JWT)** | Login and protected routes (`config/passport.js`, `middleware/auth.js`) | The standard Node auth library. The local strategy checks email and password; the JWT strategy checks the token on each request. |
| **jsonwebtoken (JWT)** | The login token (`utils/tokens.js`) | The server keeps no sessions, so it is easy to scale. The token is stored in an **httpOnly cookie**, so JavaScript in the page cannot steal it. |
| **bcrypt** | Hashes passwords (12 rounds) | Passwords are never stored as plain text. |
| **cookie-parser** | Reads the login cookie | Needed for the cookie-based JWT. |
| **helmet** | Adds secure HTTP headers | Protects against common attacks such as clickjacking and MIME sniffing. |
| **cors** | Only the frontend's address may call the API (`CLIENT_URL`) | Other websites can't use the API with the user's cookie. |
| **express-rate-limit** | 300 requests per 15 min overall, 30 per 15 min on login/register, 5 per hour on the contact form | Stops password-guessing (brute force) and spam. |
| **Stripe** | Card payments through Stripe Checkout and a webhook (`services/payments.js`, `controllers/paymentController.js`) | Secure payments. Card details never touch my server. |
| **Nodemailer** | Sends emails (`utils/mailer.js`) | Password reset links and contact form messages. |
| **dotenv** | Loads secrets from `.env` | Keeps secrets (database URL, JWT secret, Stripe keys) out of the code. |
| **nodemon** | Restarts the server when a file changes (`npm run dev`) | Faster development. |

### Tools and hosting

- **Git and GitHub**: version control.
- **Postman** (`postman/`): a collection for testing every API endpoint by hand.
- **Vercel** (`client/vercel.json`): hosts the frontend. Every link is sent to `index.html`, so React Router works.

---

## 2. Folder structure

```
bookstore-project/
├── client/                    React frontend
│   ├── index.html             contains the page-turning splash loader
│   └── src/
│       ├── main.jsx           entry point; hides the splash after 2 page turns
│       ├── App.jsx            routes and layout (header, footer, full-width pages)
│       ├── api/axios.js       shared API client
│       ├── app/store.js       Redux store
│       ├── features/          Redux slices and logic: books, cart, auth, orders, admin, lists, blog
│       ├── components/        Header, MegaMenu, BookTile, QuickView, CartDrawer, PageBanner, ...
│       ├── pages/             Home, BookDetails, Checkout, Orders, Profile, About, Contact, admin/...
│       └── utils/format.js    INR price format (₹), discount %, URL slugs
│
├── server/                    Express backend
│   ├── server.js              starts the app: checks env, checks the DB, listens on a port, runs the payment cleanup
│   ├── app.js                 middleware (helmet, cors, json, cookies, CSRF check, rate limits), routes, error handler
│   ├── config/                db.js (connection pool and transaction helper), passport.js
│   ├── routes/                URL → controller mapping
│   ├── controllers/           request handlers (books, cart, orders, auth, admin, contact, payment)
│   ├── services/              order and Stripe payment logic
│   ├── middleware/            requireAuth, requireAdmin, validate
│   ├── validators/schemas.js  Zod schemas
│   ├── utils/                 tokens, pricing, mailer, HttpError, serializers
│   ├── db/schema.sql          tables, indexes, constraints
│   └── scripts/               migrate.js, seed.js (sample books), setPassword.js
│
└── postman/                   API test collection
```

**Backend layers.** Each request passes through these in order. Each layer has one job, which makes the code easier to read and change.

```
Route  →  Middleware (auth, validate)  →  Controller  →  Database (pg)  →  Serializer  →  JSON response
```

---

## 3. Database design (PostgreSQL)

| Table | Holds |
|-------|-------|
| `users` | name, email, bcrypt password, role (`user` / `admin`), saved address, `token_version` |
| `books` | title, author, price, mrp, stock, category, publisher, language, year, cover image |
| `cart` | one row per user and book, with the quantity |
| `orders` | user, status, payment method and status, shipping address, totals, note |
| `order_items` | the books in each order, with the price **at the time of purchase** |
| `password_resets` | hashed one-time reset tokens with an expiry time |
| `contact_messages` | messages sent from the Contact page |

- **Constraints** (`CHECK price > 0`, allowed status values, foreign keys) keep bad data out even if the code has a bug.
- **Indexes** on category, created date and order status keep searches fast.
- `schema.sql` is safe to run again (`IF NOT EXISTS`). Commands:
  - `npm run db:migrate` creates or updates the tables.
  - `npm run db:seed` adds 46 sample books.

---

## 4. How the main features work

### 4.1 Browsing books
1. The Home or Collection page dispatches `fetchBooks({ category, publisher, minPrice, maxPrice, sort, page })`.
2. Axios sends `GET /api/books?category=Fiction&sort=best_selling&page=1`.
3. The server checks the query with Zod, then builds a **parameterised SQL** query. This prevents SQL injection.
4. "Best selling" adds up the quantities in `order_items`, ignoring cancelled and unpaid orders.
5. The books are returned as JSON. React shows them as `BookTile`s; prices are formatted in ₹ with `Intl.NumberFormat("en-IN")`.

### 4.2 Register and login (authentication)
1. The user submits email and password to `POST /api/auth/login`.
2. Passport's local strategy finds the user and checks the password with `bcrypt.compare`. When the email doesn't exist it compares against a dummy hash, so the response time doesn't reveal which emails are registered.
3. The server signs a JWT `{ sub: userId, tv: token_version }` and sends it as an **httpOnly, Secure, SameSite cookie**.
4. The browser sends the cookie automatically on every request. Page JavaScript never sees the token.
5. Protected routes use `requireAuth`. Passport-JWT checks the token, loads the user from the database, and checks that `token_version` still matches.
6. **Logout everywhere:** changing or resetting the password increases `token_version`, so every old token stops working.
7. **Admin routes** also use `requireAdmin`, which checks `role === "admin"`.

### 4.3 Forgot password
1. A random 32-byte token is created. Only its **SHA-256 hash** is stored in the database.
2. The link with the real token is emailed with Nodemailer.
3. When the link is used, the token is hashed and looked up, then deleted (one use only). The link also expires.

### 4.4 Cart
- The cart is stored in the database (the `cart` table), so it is the same on every device.
- "Add to cart" opens the **cart drawer**. There you can change quantities, add a note and see the subtotal in ₹.

### 4.5 Checkout and placing an order (the most important part)
1. The user fills in the address, chooses a shipping speed and a payment method (Card / Cash on delivery), then clicks **Complete order**.
2. `POST /api/orders` runs inside **one database transaction**:
   - It locks the book rows with `SELECT ... FOR UPDATE`, so two buyers can't buy the last copy at the same moment.
   - It checks stock, then reduces it.
   - It recalculates prices **on the server**. Prices sent by the browser are never trusted.
     - Shipping is free from ₹499. Otherwise standard delivery is ₹49 and express is ₹99.
   - It inserts the `orders` and `order_items` rows and empties the cart.
   - If any step fails, everything is rolled back with `ROLLBACK`.
3. **Card payment:** the order starts as `pending_payment` and the stock is held. The user is sent to **Stripe Checkout**.
   - Stripe calls my **webhook**. The server checks Stripe's signature, then marks the order `placed` and `paid`.
   - A background job runs **every 5 minutes** (`sweepStalePayments`). It cancels payments that were abandoned and puts the stock back.
4. **Cash on delivery:** the order is `placed` straight away.
5. Order status flow: `pending_payment → placed → shipped → delivered`, or `cancelled`.

### 4.6 Admin panel (`/admin`)
- Add, edit and delete books (with MRP, for the discount badge).
- View all orders and change their status.
- View users and change their role.
- Read Contact-page messages.

### 4.7 Other pages
- **Home:** hero, store facts, categories, new arrivals, festival banner, featured author, special offer, daily deals, gifts, latest news and publishers.
- **Mega menu:** shows categories on hover; each opens its collection page.
- **Book details:** quantity selector, Add to cart, Buy it now, Wishlist, tabs and related books.
- **Quick view and compare:** on hover over a book tile.
- **Brands:** a page per publisher.
- **About, Blog, FAQ and Contact:** the contact form saves the message in the database and emails the shop.
- **Mobile:** a slide-in menu and a mobile cart drawer.
- **Splash loader:** an open-book animation turns 2 pages before the site appears.

---

## 5. Security measures

| Threat | Protection |
|--------|------------|
| Stolen passwords | bcrypt hashing (12 rounds) |
| Token theft through XSS | JWT kept in an **httpOnly** cookie |
| CSRF (fake requests sent from other sites) | SameSite cookie, the `X-Requested-With` header is required, and CORS allows only my frontend |
| SQL injection | Every query uses parameters (`$1, $2`) |
| Bad or malicious input | Zod validation on every request body and query |
| Brute force and spam | Rate limits on the API, on auth and on the contact form |
| Price tampering | Totals are always recalculated on the server |
| Overselling stock | Transactions and `FOR UPDATE` row locks |
| Fake payment confirmations | The Stripe webhook signature is checked |
| Large-payload attacks | JSON body limit of 10 KB |
| Leaked secrets | Secrets live only in `server/.env`, which git ignores. The client `.env` contains only the API URL. |
| Insecure headers | helmet |

---

## 6. How to run it

```bash
# 1. Backend
cd server
npm install
# create server/.env from .env.example: DATABASE_URL, JWT_SECRET, CLIENT_URL, (Stripe and SMTP are optional)
npm run db:migrate      # create the tables
npm run db:seed         # add sample books
npm run dev             # http://localhost:5000

# 2. Frontend (in a second terminal)
cd client
npm install
npm run dev             # http://localhost:5173
```

---

## 7. What I would add next (honest limitations)

- **Automated tests:** Jest or Vitest with Supertest for the API. Today it is tested by hand with Postman.
- **Redis:** to cache book lists and categories, and to share rate-limit counts between servers.
- **A job queue (BullMQ):** for emails and the payment cleanup, so failed jobs are retried.
- **Structured logging (pino) and error monitoring (Sentry).**
- **Docker and GitHub Actions CI/CD**, plus a proper migration tool.

---

## 8. Short summary to say out loud

> "It's a full-stack bookstore built with **React, Redux Toolkit and Tailwind** on the frontend, and **Node.js, Express and PostgreSQL** on the backend.
>
> - **Login:** users log in with **JWT stored in an httpOnly cookie**, and passwords are hashed with **bcrypt**.
> - **Validation:** every request is checked with **Zod**.
> - **Orders:** placed inside a **database transaction with row locks**, so stock and totals are always correct.
> - **Payments:** made through **Stripe Checkout**, confirmed by a signed webhook.
> - **Security:** helmet, CORS, rate limiting and CSRF protection.
> - **Admins:** have a panel to manage books, orders, users and messages."
