const express = require("express");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const { cartAddSchema, cartUpdateSchema } = require("../validators/schemas");
const c = require("../controllers/cartController");

const router = express.Router();
router.use(requireAuth);

router.get("/", c.getCart);
router.post("/", validate(cartAddSchema), c.addToCart);
router.patch("/:id", validate(cartUpdateSchema), c.updateCartItem);
router.delete("/:id", c.removeCartItem);

module.exports = router;
