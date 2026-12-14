const passport = require("../config/passport");
const HttpError = require("../utils/httpError");

// Needs a valid "Authorization: Bearer <JWT>"; sets req.user (the full users row).
const requireAuth = (req, res, next) =>
  passport.authenticate("jwt", { session: false }, (err, user) => {
    if (err) return next(err);
    if (!user) return next(new HttpError(401, "Please log in again."));
    req.user = user;
    next();
  })(req, res, next);

// Use after requireAuth.
const requireAdmin = (req, res, next) =>
  req.user?.role === "admin" ? next() : next(new HttpError(403, "Admins only."));

module.exports = { requireAuth, requireAdmin };
