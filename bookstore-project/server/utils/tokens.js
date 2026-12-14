const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const JWT_OPTIONS = { algorithm: "HS256", expiresIn: process.env.JWT_EXPIRES_IN || "1d" };

// sub = user id, tv = token version. Changing or resetting the password bumps the user's
// token_version, which makes every older token invalid (see config/passport.js).
const signToken = (user) => jwt.sign({ sub: user.id, tv: user.token_version ?? 0 }, process.env.JWT_SECRET, JWT_OPTIONS);

// The JWT lives in an httpOnly cookie: page scripts can't read it, so an XSS bug can't steal it.
// SameSite=lax works when the site and API share a domain (localhost:5173 → localhost:5000 is fine).
// A site and API on different domains (e.g. Vercel + Render) need COOKIE_SAMESITE=none, which requires HTTPS.
const COOKIE_NAME = "token";
const cookieOptions = () => {
  const sameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  return {
    httpOnly: true,
    secure: sameSite === "none" || process.env.NODE_ENV === "production",
    sameSite,
    path: "/",
  };
};

// Sign a token for the user and set it as the cookie, expiring with the token.
const setAuthCookie = (res, user) => {
  const token = signToken(user);
  const { exp } = jwt.decode(token);
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: exp * 1000 - Date.now() });
};
const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, cookieOptions());

// Password reset tokens: the random token goes in the emailed link; only its sha256 is stored.
const newResetToken = () => crypto.randomBytes(32).toString("hex");
const sha256 = (text) => crypto.createHash("sha256").update(text).digest("hex");

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie, newResetToken, sha256 };
