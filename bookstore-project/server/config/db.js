const { Pool } = require("pg");
require("dotenv").config();

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is missing. Copy it from Neon (Dashboard → your project → Connect) into server/.env");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true }, // Neon only accepts SSL connections
  max: Number(process.env.DB_POOL_MAX) || 10,
  idleTimeoutMillis: 30_000, // Neon closes idle connections; let the pool drop them first
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (err) => console.error("Postgres pool error:", err.message));

// Run fn(client) inside BEGIN/COMMIT; rolls back if it throws.
pool.transaction = async (fn) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

module.exports = pool;
