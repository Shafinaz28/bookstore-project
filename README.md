# Bookstore Project

A bookstore backend built with Node.js, Express, and PostgreSQL. It provides account registration and login, book catalog management, shopping carts, and checkout/order APIs.

> **Project status:** The server-side API is implemented. A frontend has not yet been added to the `client` directory. The API expects a PostgreSQL schema to exist; see [Database requirements](#database-requirements).

## Features

- Register and log in with passwords hashed using bcrypt.
- Authenticate protected requests with JSON Web Tokens (JWT).
- Browse books, search by title or author, filter by category and price, sort, and paginate.
- Restrict creating, editing, and deleting books to admin users.
- Add books to a cart, change quantities, and remove items, with stock checks.
- Check out a cart, save an order and its items, reduce book stock, and clear the cart in a database transaction.
- View the signed-in user's orders and the items in an order.

## Technology

- Node.js and Express 5
- PostgreSQL using `pg`
- bcrypt for password hashing
- jsonwebtoken for authentication
- dotenv for local environment configuration
- nodemon for development

## Project layout

```text
bookstore-project/
├── client/                  # Frontend directory; no frontend source is present yet
└── server/
    ├── app.js               # Express app and route mounting
    ├── server.js            # Database connection and HTTP server startup
    ├── config/db.js         # PostgreSQL connection pool
    ├── controllers/         # Auth, books, cart, and order handlers
    ├── middleware/          # JWT authentication and admin authorization
    ├── routes/              # API endpoint definitions
    ├── package.json
    └── .env                 # Local secrets/configuration; do not share or commit
```

## Prerequisites

- Node.js and npm
- A running PostgreSQL server and a database for this project
- The required database tables (see below)

## Configure and run

1. Open a terminal in the server directory:

   ```powershell
   cd "C:\Users\Admin\OneDrive\Desktop\bookstore project\bookstore-project\server"
   ```

2. Install dependencies if they are not installed:

   ```powershell
   npm install
   ```

3. Configure `server/.env` with your own local PostgreSQL connection details and a long, random JWT secret:

   ```dotenv
   PORT=5000
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=your_local_database_user
   DB_PASSWORD=your_local_database_password
   DB_NAME=your_bookstore_database
   JWT_SECRET=replace_with_a_long_random_secret
   ```

   Use values appropriate to your machine. Never commit or share real credentials. If a real secret has already been exposed or committed, rotate it.

4. Create the database tables described in [Database requirements](#database-requirements). The server checks that it can connect to PostgreSQL at startup, but the API needs the tables to exist when it runs queries.

5. Start the development server:

   ```powershell
   npm run dev
   ```

   Or start it without nodemon:

   ```powershell
   npm start
   ```

   The server defaults to `http://localhost:5000`. A successful startup logs a PostgreSQL connection message and the server URL. `GET /` should return a welcome message.

## How requests are handled

1. Express receives a request and matches it to a route in `server/routes/`.
2. Protected routes run JWT authentication middleware. Admin book-management routes also run admin authorization middleware.
3. The route calls a controller in `server/controllers/`.
4. The controller reads or updates PostgreSQL and returns a JSON response.

For protected routes, send the login token in this header:

```http
Authorization: Bearer YOUR_TOKEN
```

## API reference

Base URL: `http://localhost:5000`

### Authentication

| Method | Path | Access | Request JSON |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{"name":"Sam","email":"sam@example.com","password":"password123"}` |
| POST | `/api/auth/login` | Public | `{"email":"sam@example.com","password":"password123"}` |

Registration requires a name, valid email, and password with at least 8 characters. Login returns a JWT token and the user's public details. Registration does not return a token; log in after registering.

### Books

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/books` | Public | List/search/filter/sort/paginate books |
| GET | `/api/books/:id` | Public | Get one book |
| POST | `/api/books` | Admin | Create a book |
| PUT | `/api/books/:id` | Admin | Update a book |
| DELETE | `/api/books/:id` | Admin | Delete a book |

Book create/update JSON fields:

```json
{
  "title": "Example Book",
  "author": "A. Writer",
  "description": "A short description",
  "price": 19.99,
  "stock": 10,
  "category": "Fiction",
  "image_url": "https://example.com/book.jpg"
}
```

`title`, `author`, `price`, and `stock` are required for create/update. Price must be greater than zero and stock cannot be negative.

Supported `GET /api/books` query parameters:

| Parameter | Meaning |
|---|---|
| `search` | Match book title or author |
| `category` | Filter category |
| `minPrice`, `maxPrice` | Inclusive price bounds |
| `sort` | `newest` (default), `oldest`, `price_asc`, or `price_desc` |
| `page` | Page number, starting at 1 (default 1) |
| `limit` | Page size from 1 to 100 (default 10) |

Example:

```text
GET /api/books?search=history&category=Nonfiction&minPrice=5&maxPrice=30&sort=price_asc&page=1&limit=10
```

The list response contains a `books` array and `pagination` information.

### Cart

All cart routes require a JWT.

| Method | Path | Request JSON | Purpose |
|---|---|---|---|
| POST | `/api/cart` | `{"book_id":1,"quantity":1}` | Add a book or increase its cart quantity |
| GET | `/api/cart` | — | Get the signed-in user's cart |
| PUT | `/api/cart/:id` | `{"quantity":2}` | Set a cart item's quantity |
| DELETE | `/api/cart/:id` | — | Remove a cart item |

Quantities must be positive whole numbers and cannot exceed available stock.

### Orders and checkout

All order routes require a JWT.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/checkout` | Create an order from the signed-in user's cart |
| GET | `/api/orders` | List the signed-in user's orders |
| GET | `/api/orders/:orderId/items` | Get items for one of the user's orders |

Checkout requires a non-empty cart and sufficient stock. It saves the order and items, reduces stock, and clears the cart as one transaction.

## Database requirements

The controllers issue SQL queries against these tables and columns. Use appropriate PostgreSQL types, primary keys, foreign keys, and constraints when creating the schema:

- `users`: `id`, `name`, `email`, `password`, `role`. Email should be unique. The registration handler expects a default role for new users.
- `books`: `id`, `title`, `author`, `description`, `price`, `stock`, `category`, `image_url`.
- `cart`: `id`, `user_id`, `book_id`, `quantity`. A unique constraint on `(user_id, book_id)` is required for the cart upsert.
- `orders`: `id`, `user_id`, `total_amount`, `created_at`.
- `order_items`: `id`, `order_id`, `book_id`, `quantity`, `price`.

The API code depends on these names and relationships. If a request returns a PostgreSQL error such as `relation "books" does not exist`, create or apply the schema before retrying.

## Test the API with Postman or Thunder Client

1. Start PostgreSQL and the backend.
2. Send `GET http://localhost:5000/` to verify the server responds.
3. Send `POST http://localhost:5000/api/auth/register` with the registration JSON above.
4. Send `POST http://localhost:5000/api/auth/login` with the same email and password. Copy the `token` from the JSON response.
5. Send `GET http://localhost:5000/api/books`. Add books to the database first if the result is empty.
6. For a protected request, set Authorization to **Bearer Token** in Postman and paste the token.
7. Test `POST /api/cart`, `GET /api/cart`, then `POST /api/checkout`. Finally, test `GET /api/orders`.

To test admin-only book routes, the account must have `role = 'admin'` in the database. There is no API endpoint for granting admin access. For local development only, an administrator can update a trusted account directly in PostgreSQL, for example:

```sql
UPDATE users SET role = 'admin' WHERE email = 'sam@example.com';
```

Do not expose an unauthenticated admin-role update in a real application.

## Troubleshooting

- **Database connection failed:** Confirm PostgreSQL is running and `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` match your local database.
- **Database relation/table does not exist:** Create the required schema and confirm the application is connected to the expected database.
- **401 Unauthorized:** Log in again and send `Authorization: Bearer <token>`.
- **403 Admin only:** The token belongs to a non-admin user; admin routes require an admin role.
- **Empty books list:** Add book records through an admin account or insert test data in your development database.
- **Checkout says cart is empty / stock is insufficient:** Add an available book to the cart and check its stock.

## Current development priorities

1. Create a versioned database schema/migration and development seed data.
2. Verify each endpoint in Postman, including invalid input, unauthorized access, and insufficient stock.
3. Build the client application in `client/` and connect it to the API.
4. Add automated API tests and production deployment configuration.
