// Creates or upgrades the tables: npm run db:migrate
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("../config/db");

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, "..", "db", "schema.sql"), "utf8");
  try {
    await pool.transaction((client) => client.query(sql));
    console.log("✅ Database schema is up to date");
  } catch (err) {
    console.error("❌ Migration failed (nothing was changed):", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
