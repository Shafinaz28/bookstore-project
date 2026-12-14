// Adds sample books and an admin account: npm run db:seed
// - Books come from db/sample-books.json and are only added when the books table is empty.
// - The admin is created from ADMIN_EMAIL / ADMIN_PASSWORD in .env, only if that email isn't taken.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const pool = require("../config/db");

(async () => {
  try {
    const { rows: [{ count }] } = await pool.query("SELECT COUNT(*)::int AS count FROM books");
    if (count > 0) {
      console.log(`ℹ️  ${count} books already exist; skipping sample books`);
    } else {
      const books = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "db", "sample-books.json"), "utf8"));
      await pool.transaction(async (client) => {
        for (const b of books) {
          await client.query(
            `INSERT INTO books (title, author, description, price, stock, category, image_url, publisher, pages, language, published_year, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
            [b.title, b.author, b.description, b.price, b.stock, b.category, b.image_url || null,
             b.publisher || null, b.pages || null, b.language || null, b.published_year || null, b.created_at || new Date()],
          );
        }
      });
      console.log(`✅ Added ${books.length} sample books`);
    }

    const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = "Admin" } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      console.log("ℹ️  Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to create an admin account");
    } else if (ADMIN_PASSWORD.length < 8) {
      console.log("❌ ADMIN_PASSWORD must be at least 8 characters; admin not created");
      process.exitCode = 1;
    } else {
      const email = ADMIN_EMAIL.trim().toLowerCase();
      const { rows } = await pool.query(
        `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, 'admin')
         ON CONFLICT (email) DO NOTHING RETURNING id`,
        [ADMIN_NAME, email, await bcrypt.hash(ADMIN_PASSWORD, 12)],
      );
      console.log(rows.length ? `✅ Created admin ${email}` : `ℹ️  ${email} already exists; not changed`);
    }
  } catch (err) {
    console.error("❌ Seeding failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
