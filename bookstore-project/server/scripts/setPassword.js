// Set a new password for a user directly in the database.
// Usage (from the server folder):
//   node scripts/setPassword.js admin@example.com "MyNewStrongPassword123"

require("dotenv").config();
const bcrypt = require("bcrypt");
const pool = require("../config/db");

const [email, newPassword] = process.argv.slice(2);

async function main() {
  if (!email || !newPassword) {
    console.log('Usage: node scripts/setPassword.js you@example.com "NewPassword"');
    process.exit(1);
  }
  if (newPassword.length < 8) throw new Error("Use at least 8 characters");

  // Find the password column in the users table (password, password_hash, ...).
  const cols = await pool.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'users' AND column_name ILIKE '%password%' AND column_name NOT ILIKE '%reset%'`
  );
  if (!cols.rowCount) throw new Error("Could not find a password column in the users table");
  const column = cols.rows[0].column_name;

  const hash = await bcrypt.hash(newPassword, 10);
  const result = await pool.query(
    `UPDATE users SET "${column}" = $1 WHERE LOWER(email) = LOWER($2)`,
    [hash, email]
  );

  if (result.rowCount) console.log(`✅ Password updated for ${email}`);
  else console.log(`❌ No user found with email ${email}`);
  await pool.end();
}

main().catch(async (err) => {
  console.error("❌", err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});