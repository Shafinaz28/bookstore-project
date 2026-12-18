const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

const passport = require("./config/passport");
const pool = require("./config/db");
const HttpError = require("./utils/httpError");

const app = express();

app.set("trust proxy", 1);

// MIDDLEWARE
app.use(helmet());
// CLIENT_URL may list several origins separated by commas (e.g. local + deployed site).
const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((o) => o.trim());
// credentials: true lets the browser send the auth cookie to the API.
app.use(cors({ origin: origins, credentials: true }));

// Stripe webhook: must see the raw body to check Stripe's signature, so it comes before express.json().
// Not a browser request: no cookie, no CSRF header.
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }), require("./controllers/paymentController").webhook);

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(passport.initialize());

// CSRF protection for cookie auth: requests that change something must carry X-Requested-With.
// A browser only lets another site add that header after a CORS check, and CORS only allows CLIENT_URL,
// so a forged form or fetch from another site is refused here.
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.get("X-Requested-With") !== "XMLHttpRequest") {
    return res.status(403).json({ message: "Missing X-Requested-With header" });
  }
  next();
});

// LIMITERS
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT) || 300,
  message: { message: "Too many requests. Please slow down." },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 30,
  skip: (req) => req.method === "GET", // /auth/me is called on every page load
  message: { message: "Too many attempts. Please try again later." },
});

app.get("/", (req, res) => res.send("Welcome to Book Store Backend 🚀"));

// Health check for the host: is the API up and can it reach the database?
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false, message: "Database unreachable" });
  }
});

// ROUTES
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter, require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/books", require("./routes/bookRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/contact", require("./routes/contactRoutes"));
app.get("/api/payments/config", require("./controllers/paymentController").config);

// 404 FOR UNKNOWN ROUTES
app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// ERROR HANDLER: HttpError → its status and message; bad JSON → 400; anything else → 500 (details only in the log).
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request body is too large" });
  console.error(err);
  res.status(500).json({ message: "Server Error" });
});

module.exports = app;
