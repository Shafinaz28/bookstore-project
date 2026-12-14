const bcrypt = require("bcrypt");
const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const { setAuthCookie } = require("../utils/tokens");
const { toUser } = require("../utils/serialize");

// PATCH /api/users/me { name, email, currentPassword? }  → { user }
// Changing the email needs the current password.
const updateMe = async (req, res) => {
  const { name, email, currentPassword } = req.body;
  if (email !== req.user.email) {
    if (!currentPassword) throw new HttpError(400, "Enter your current password to change your email.");
    if (!(await bcrypt.compare(currentPassword, req.user.password))) throw new HttpError(400, "Your current password is incorrect.");
  }
  try {
    const { rows } = await pool.query("UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING *", [name, email, req.user.id]);
    res.json({ user: toUser(rows[0]) });
  } catch (err) {
    if (err.code === "23505") throw new HttpError(409, "Another account already uses this email.");
    throw err;
  }
};

// PATCH /api/users/me/password { currentPassword, newPassword }  → { message }
// Logs out every other device (token_version + 1) and sets a fresh cookie for this one.
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!(await bcrypt.compare(currentPassword, req.user.password))) throw new HttpError(400, "Your current password is incorrect.");
  if (currentPassword === newPassword) throw new HttpError(400, "The new password must be different from the current one.");

  const user = await pool.transaction(async (client) => {
    const { rows } = await client.query(
      "UPDATE users SET password = $1, token_version = token_version + 1 WHERE id = $2 RETURNING *",
      [await bcrypt.hash(newPassword, 12), req.user.id],
    );
    await client.query("DELETE FROM password_resets WHERE user_id = $1", [req.user.id]); // old reset links stop working
    return rows[0];
  });
  setAuthCookie(res, user);
  res.json({ message: "Your password is changed." });
};

// PUT /api/users/me/address { address }  /  DELETE /api/users/me/address  → { user }
const saveAddress = async (req, res) => {
  const { rows } = await pool.query("UPDATE users SET address = $1 WHERE id = $2 RETURNING *", [req.body.address, req.user.id]);
  res.json({ user: toUser(rows[0]) });
};
const deleteAddress = async (req, res) => {
  const { rows } = await pool.query("UPDATE users SET address = NULL WHERE id = $1 RETURNING *", [req.user.id]);
  res.json({ user: toUser(rows[0]) });
};

module.exports = { updateMe, changePassword, saveAddress, deleteAddress };
