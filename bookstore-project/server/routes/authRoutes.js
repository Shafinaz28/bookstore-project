const express = require("express");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const { registerSchema, loginSchema, forgotSchema, resetSchema } = require("../validators/schemas");
const c = require("../controllers/authController");

const router = express.Router();

router.post("/register", validate(registerSchema), c.register);
router.post("/login", validate(loginSchema), c.login);
router.post("/logout", c.logout);
router.get("/me", requireAuth, c.me);
router.post("/forgot-password", validate(forgotSchema), c.forgotPassword);
router.post("/reset-password", validate(resetSchema), c.resetPassword);

module.exports = router;
