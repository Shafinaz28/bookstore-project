const bcrypt = require("bcrypt");
const passport = require("../config/passport");
const pool = require("../config/db");
const HttpError = require("../utils/httpError");
const { setAuthCookie, clearAuthCookie, newResetToken, sha256 } = require("../utils/tokens");
const { toUser } = require("../utils/serialize");
const { sendMail } = require("../utils/mailer");

const RESET_MINUTES = 30;
// Log the user in: set the auth cookie and answer with the user (the token itself never reaches page scripts).
const startSession = (res, user, status = 200) => {
  setAuthCookie(res, user);
  res.status(status).json({ user: toUser(user) });
};

// POST /api/auth/register  → 201 { user } + auth cookie   (signing up also logs you in)
const register = async (req, res) => {
  const { name, email, password } = req.body;
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING RETURNING *`,
    [name, email, hash],
  );
  if (!rows[0]) throw new HttpError(409, "An account with this email already exists. Try logging in.");
  startSession(res, rows[0], 201);
};

// POST /api/auth/login  → { user } + auth cookie   (Passport local strategy checks the password)
const login = (req, res, next) =>
  passport.authenticate("local", { session: false }, (err, user, info) => {
    if (err) return next(err);
    if (!user) return next(new HttpError(401, info?.message || "Incorrect email or password."));
    startSession(res, user);
  })(req, res, next);

// POST /api/auth/logout → 204, clears the cookie
const logout = (req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
};

// GET /api/auth/me  → { user }
const me = (req, res) => res.json({ user: toUser(req.user) });

// POST /api/auth/forgot-password  → always the same answer, so it can't be used to find accounts.
const forgotPassword = async (req, res) => {
  const { rows } = await pool.query("SELECT id, email, name FROM users WHERE email = $1", [req.body.email]);
  const user = rows[0];
  let devResetUrl;

  if (user) {
    const token = newResetToken();
    await pool.transaction(async (client) => {
      await client.query("DELETE FROM password_resets WHERE user_id = $1", [user.id]); // only the newest link works
      await client.query(
        `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, now() + make_interval(mins => $3))`,
        [user.id, sha256(token), RESET_MINUTES],
      );
    });
    const url = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}`;
    const sent = await sendMail({
      to: user.email,
      subject: "Reset your BookStore password",
      text: `Hi ${user.name},\n\nUse this link to choose a new password. It works once and expires in ${RESET_MINUTES} minutes:\n${url}\n\nIf you didn't ask for this, you can ignore this email.`,
    });
    // Without email set up, development returns the link so the flow can be tried.
    if (!sent && process.env.NODE_ENV !== "production") devResetUrl = url;
  }

  res.json({
    message: "If an account exists for that email, we've sent a link to reset the password.",
    ...(devResetUrl && { devResetUrl }),
  });
};

// POST /api/auth/reset-password { token, password }
const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  const invalid = new HttpError(400, "This reset link is invalid or has expired. Please request a new one.");

  const email = await pool.transaction(async (client) => {
    const { rows } = await client.query(
      `DELETE FROM password_resets WHERE token_hash = $1 RETURNING user_id, expires_at`, // one-time use
      [sha256(token)],
    );
    const reset = rows[0];
    if (!reset || new Date(reset.expires_at) < new Date()) throw invalid;

    const { rows: users } = await client.query(
      `UPDATE users SET password = $1, token_version = token_version + 1 WHERE id = $2 RETURNING email`,
      [await bcrypt.hash(password, 12), reset.user_id],
    );
    await client.query("DELETE FROM password_resets WHERE user_id = $1", [reset.user_id]);
    return users[0].email;
  });

  res.json({ message: "Your password is reset. You can log in now.", email });
};

module.exports = { register, login, logout, me, forgotPassword, resetPassword };
