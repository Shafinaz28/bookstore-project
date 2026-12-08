# Online Bookstore Project Report

## 1. Project title

**Online Bookstore**

## 2. Abstract

The Online Bookstore project is a web application backend for managing a book catalog and the customer purchase flow. The backend is built with Node.js and Express and stores application data in PostgreSQL. It provides APIs for registering and logging in users, browsing and managing books, maintaining a shopping cart, and checking out orders. Passwords are hashed with bcrypt, JWTs authenticate protected requests, and admin middleware restricts book-management operations.

The backend API is the implemented portion of the project. A client interface and a confirmed database schema/setup script remain future work. See the [README](./README.md) for developer setup and API instructions.

## 3. Problem statement

Customers need a convenient way to find books, maintain a cart, and place orders. Store administrators need a way to manage catalog information. The project provides a backend API to support those activities while keeping user-specific cart and order data associated with authenticated accounts.

## 4. Objectives

- Provide user registration and login.
- Securely store user passwords as hashes rather than plain text.
- Authenticate API requests using signed JWTs.
- Support book catalog retrieval, search, filters, sorting, and pagination.
- Restrict catalog creation, updates, and deletion to admins.
- Let authenticated customers manage their carts with inventory checks.
- Convert a cart to an order, save order details, and update book inventory.
- Provide API endpoints that a future frontend can consume.

## 5. Scope

### Included in the current backend

- Registration and login.
- Public book listing and individual book retrieval.
- Admin-only book create, update, and delete operations.
- Per-user cart retrieval and management.
- Checkout, order history, and order-item retrieval.
- PostgreSQL queries and transaction handling in checkout.

### Not yet confirmed or implemented

- Frontend pages and user interface in the `client/` directory.
- A versioned database schema/migration and seed-data workflow.
- Payment gateway integration, shipping, refunds, or email notifications.
- Automated API test coverage and deployment configuration.

## 6. Users and permissions

| User type | Capabilities |
|---|---|
| Visitor | Register, log in, and browse books |
| Authenticated customer | Manage own cart, check out, and view own orders |
| Admin | Perform customer actions and create, update, or delete books |

New users receive the default role defined in the database schema. Admin privileges must be assigned through a trusted administrative process; the current API does not provide an endpoint to grant admin status.

## 7. Technology stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express | HTTP server and API routing |
| PostgreSQL | Relational data storage |
| `pg` | PostgreSQL connection pool and SQL queries |
| bcrypt | Password hashing and password verification |
| jsonwebtoken | JWT creation and verification |
| dotenv | Loading local environment configuration |
| nodemon | Restarting the server during development |

## 8. System architecture

The application follows a small Express API architecture:

1. `server.js` loads environment configuration, connects to PostgreSQL, and starts listening for requests.
2. `app.js` configures Express middleware and mounts route groups.
3. Route files map HTTP methods and paths to controller functions.
4. Authentication middleware validates bearer tokens and attaches the user identity to the request.
5. Admin middleware checks the user's role before allowing admin-only book operations.
6. Controllers validate request data, execute parameterized SQL queries, and return JSON responses.

### Main code areas

- `server/config/db.js`: PostgreSQL pool configuration.
- `server/controllers/`: authentication, book, cart, and order logic.
- `server/middleware/`: JWT authentication and admin authorization.
- `server/routes/`: endpoint declarations.
- `server/app.js`: Express setup and route mounting.
- `server/server.js`: database connection and server startup.

## 9. Database design requirements

The code expects five relational tables:

| Table | Purpose | Important data |
|---|---|---|
| `users` | Customer and admin accounts | Name, unique email, password hash, role |
| `books` | Catalog and inventory | Title, author, price, stock, category, image URL |
| `cart` | Customer shopping cart | User, book, quantity |
| `orders` | Checkout records | User, total amount, creation time |
| `order_items` | Book lines preserved for each order | Order, book, quantity, purchase price |

Important constraints include unique user emails, a unique `(user_id, book_id)` pair in `cart`, and foreign keys connecting carts and orders to their users and books. The cart uniqueness constraint is required by the API's `ON CONFLICT` upsert. Exact column types and delete behavior should be set in the schema/migrations.

## 10. Main workflows

### Registration and login

1. A user submits their name, email, and password to registration.
2. The API checks required fields, validates the email, and enforces a minimum password length.
3. The password is hashed with bcrypt before the user is inserted.
4. At login, the submitted password is compared against the stored hash.
5. A successful login returns a signed JWT containing the user's identity and role.

### Catalog browsing and administration

- Visitors can retrieve books and use search, category/price filters, sorting, and pagination.
- Admin requests pass through JWT authentication and role checks before changing book records.
- Book prices must be greater than zero and stock cannot be negative.

### Cart and checkout

1. An authenticated customer adds a book and quantity to their cart.
2. The API checks that the book exists and that the requested cart quantity does not exceed stock.
3. Checkout opens a database transaction, reads the cart, and verifies stock.
4. It creates an order and order-item records, reduces inventory, deletes the cart items, and commits.
5. On a checkout failure, the transaction is rolled back.

### Order retrieval

Customers can list their own orders and request items for a specific order. The order-item query verifies the order belongs to the authenticated user.

## 11. API summary

The local server defaults to `http://localhost:5000`.

| Area | Endpoint summary |
|---|---|
| Health | `GET /` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login` |
| Books | `GET /api/books`, `GET /api/books/:id`, admin `POST /api/books`, `PUT /api/books/:id`, `DELETE /api/books/:id` |
| Cart | `POST /api/cart`, `GET /api/cart`, `PUT /api/cart/:id`, `DELETE /api/cart/:id` |
| Orders | `POST /api/checkout`, `GET /api/orders`, `GET /api/orders/:orderId/items` |

Except for health, authentication, and public book retrieval, the relevant routes require a bearer JWT. Book write routes also require an admin role. Full request examples are in the [README API reference](./README.md#api-reference).

## 12. Running and testing

### Local startup

1. Install Node.js/npm and run PostgreSQL.
2. Configure the local `server/.env` file.
3. Create the expected database and tables.
4. From `server/`, run `npm install` if dependencies are not installed.
5. Run `npm run dev`.
6. Confirm the startup output shows a database connection and server URL.

### Manual API verification

Use Postman or Thunder Client to:

1. Request `GET /` to check server availability.
2. Register a user and log in to obtain a token.
3. Fetch the book catalog.
4. Use the token to add and retrieve a cart item.
5. Check out and retrieve the resulting order.
6. Verify admin-only access is denied to a normal customer and allowed to a trusted admin account.
7. Test invalid data, missing/invalid tokens, empty carts, and insufficient stock.

**Verification status:** This report describes the code structure and behavior observed during review. It does not claim that the database has been migrated or that the endpoints have been run and tested.

## 13. Security considerations

- Store only bcrypt password hashes, never plaintext passwords.
- Keep database credentials and `JWT_SECRET` in local environment configuration, not source control.
- Use HTTPS and a strong secret in deployed environments.
- Apply least privilege to database users.
- Validate all client input and retain parameterized SQL queries.
- Protect admin accounts and do not expose admin role assignment publicly.
- Consider rate limiting, stricter CORS settings, token expiration/refresh policy, and audit logging before production.

## 14. Limitations and future work

1. Add and document a versioned PostgreSQL schema/migration.
2. Add development seed data for books and test users.
3. Build a responsive client with catalog, login/register, cart, checkout, and order-history screens.
4. Add automated tests for routes, authorization, validation, and checkout transactions.
5. Add production configuration, logging, API documentation, and deployment instructions.
6. Add payment and shipping only after defining their requirements and handling.

## 15. Conclusion

The project has a functional backend foundation for the core bookstore workflows: identity, catalog, cart, inventory-aware checkout, and orders. The next practical milestone is to establish a repeatable database schema and seed process, then verify the API end to end. After that, a frontend can integrate with the stable endpoints.
