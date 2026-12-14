const { Pool } = require("pg");
require("dotenv").config();

// Neon gives one connection string (DATABASE_URL). The separate DB_* variables still work too.
// Neon needs SSL; set DB_SSL=false only for a local Postgres without SSL.
const useSsl = process.env.DB_SSL ? process.env.DB_SSL === "true" : Boolean(process.env.DATABASE_URL);

const pool = new Pool({
  ...(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
      }),
  ssl: useSsl ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" } : false,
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
