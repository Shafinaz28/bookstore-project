const pool = require("../config/db");
const { sendMail } = require("../utils/mailer");

// POST /api/contact → 201 { ok: true }
// Saves the message (admins read it under Admin → Messages) and, when CONTACT_EMAIL is set, emails it there too.
const sendMessage = async (req, res) => {
  const { name, email, phone, message } = req.body;
  await pool.query("INSERT INTO contact_messages (name, email, phone, message) VALUES ($1, $2, $3, $4)", [name, email, phone, message]);
  if (process.env.CONTACT_EMAIL) {
    sendMail({
      to: process.env.CONTACT_EMAIL,
      subject: `New message from ${name}`,
      text: `From: ${name} <${email}>${phone ? `\nPhone: ${phone}` : ""}\n\n${message}`,
    }).catch((err) => console.error("Contact email failed:", err.message)); // the message is saved either way
  }
  res.status(201).json({ ok: true });
};

// GET /api/admin/messages → { messages } (newest first)
const getMessages = async (req, res) => {
  const { rows } = await pool.query("SELECT id, name, email, phone, message, created_at AS \"createdAt\" FROM contact_messages ORDER BY created_at DESC LIMIT 500");
  res.json({ messages: rows });
};

module.exports = { sendMessage, getMessages };
