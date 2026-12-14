require("dotenv").config();

for (const key of ["JWT_SECRET"]) {
  if (!process.env[key]) {
    console.error(`❌ ${key} is missing in .env`);
    process.exit(1);
  }
}
if (!process.env.DATABASE_URL && !process.env.DB_HOST) {
  console.error("❌ Set DATABASE_URL (Neon connection string) or DB_HOST/DB_USER/... in .env");
  process.exit(1);
}

const app = require("./app");
const pool = require("./config/db");

const PORT = process.env.PORT || 5000;

pool
  .query("SELECT 1")
  .then(() => {
    console.log("✅ Connected to PostgreSQL");
    const server = app.listen(PORT, () => console.log(`🚀 Server is running on http://localhost:${PORT}`));

    // Card orders whose customer left Stripe without paying (and no webhook arrived): settle every 5 minutes.
    const { stripe, sweepStalePayments } = require("./services/payments");
    if (stripe) {
      if (!process.env.STRIPE_WEBHOOK_SECRET) console.warn("⚠️  STRIPE_WEBHOOK_SECRET is not set: payments are confirmed by the success page and the 5-minute check only");
      const sweep = () => sweepStalePayments().catch((err) => console.error("Payment check failed:", err.message));
      sweep();
      setInterval(sweep, 5 * 60 * 1000).unref();
    } else {
      console.log("ℹ️  STRIPE_SECRET_KEY not set: card payments are off");
    }
    server.on("error", (error) => {
      console.error("❌ Could not start server:", error.message);
      process.exit(1);
    });
  })
  .catch((error) => {
    console.error("❌ Database connection failed:", error.message);
    process.exit(1);
  });
