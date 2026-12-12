const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { cartAddSchema, cartUpdateSchema } = require("../validators/schemas");

const {
  addToCart,
  getCart,
  updateCart,
  deleteCartItem,
} = require("../controllers/cartController");

const router = express.Router();

// ADD TO CART
router.post("/", authMiddleware, validate(cartAddSchema), addToCart);

// GET CART
router.get("/", authMiddleware, getCart);

// UPDATE CART
router.put("/:id", authMiddleware, validate(cartUpdateSchema), updateCart);

// DELETE CART ITEM
router.delete("/:id", authMiddleware, deleteCartItem);

module.exports = router;