// Adds sample books and an admin account: npm run db:seed
// - Books come from db/sample-books.json; ones already in the table (same title and author) are skipped.
// - The admin is created from ADMIN_EMAIL / ADMIN_PASSWORD in .env, only if that email isn't taken.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcrypt");
const pool = require("../config/db");

(async () => {
  try {
    // Adds each sample book that isn't in the table yet (same title and author), so running it again only adds new ones.
    const books = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "db", "sample-books.json"), "utf8"));
    const added = await pool.transaction(async (client) => {
      let n = 0;
      for (const b of books) {
        const { rowCount } = await client.query(
          `INSERT INTO books (title, author, description, price, mrp, stock, category, image_url, publisher, pages, language, published_year, created_at)
           SELECT $1::text, $2::text, $3::text, $4::numeric, $5::numeric, $6::int, $7::text, $8::text, $9::text, $10::int, $11::text, $12::int, $13::timestamptz
            WHERE NOT EXISTS (SELECT 1 FROM books WHERE lower(title) = lower($1) AND lower(author) = lower($2))`,
          [b.title, b.author, b.description, b.price, b.mrp || null, b.stock, b.category, b.image_url || null,
           b.publisher || null, b.pages || null, b.language || null, b.published_year || null, b.created_at || new Date()],
        );
        n += rowCount;
      }
      return n;
    });
    console.log(added ? `✅ Added ${added} sample books` : "ℹ️  All sample books are already in the database");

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
