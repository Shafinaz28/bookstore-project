const passport = require("passport");
const { Strategy: LocalStrategy } = require("passport-local");
const { Strategy: JwtStrategy } = require("passport-jwt");
const bcrypt = require("bcrypt");
const pool = require("./db");
const { COOKIE_NAME } = require("../utils/tokens");

// Compared when the email is unknown, so "no such user" takes as long as "wrong password".
const DUMMY_HASH = bcrypt.hashSync(require("crypto").randomBytes(16).toString("hex"), 12);

// POST /api/auth/login: checks email + password.
passport.use(new LocalStrategy({ usernameField: "email", session: false }, async (email, password, done) => {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [email.trim().toLowerCase()]);
    const user = rows[0];
    const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
    if (!user || !ok) return done(null, false, { message: "Incorrect email or password." });
    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

// Protected routes: the JWT comes from the httpOnly "token" cookie. The user is loaded fresh from the database,
// so a changed role applies at once, and the token version must still match.
passport.use(new JwtStrategy({
  jwtFromRequest: (req) => req.cookies?.[COOKIE_NAME] || null,
  secretOrKey: process.env.JWT_SECRET,
  algorithms: ["HS256"],
}, async (payload, done) => {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [payload.sub]);
    const user = rows[0];
    if (!user || user.token_version !== payload.tv) return done(null, false);
    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

module.exports = passport;
