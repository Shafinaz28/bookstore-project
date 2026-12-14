const express = require("express");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const { orderSchema } = require("../validators/schemas");
const c = require("../controllers/orderController");

const router = express.Router();
router.use(requireAuth);

router.post("/", validate(orderSchema), c.placeOrder);
router.get("/", c.getMyOrders);
router.get("/:id", c.getMyOrder);
router.post("/:id/cancel", c.cancelMyOrder);
// Card payments (Stripe Checkout)
router.post("/:id/pay", c.resumePayment);
router.post("/:id/confirm-payment", c.confirmPayment);
router.post("/:id/abandon", c.abandonPayment);

module.exports = router;
