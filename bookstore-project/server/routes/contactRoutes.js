const express = require("express");
const rateLimit = require("express-rate-limit");
const validate = require("../middleware/validate");
const { contactSchema } = require("../validators/schemas");
const c = require("../controllers/contactController");

const router = express.Router();

// Public, so keep it to a few messages per visitor per hour.
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  message: { message: "You've sent several messages already. Please try again later." },
});

router.post("/", contactLimiter, validate(contactSchema), c.sendMessage);

module.exports = router;
