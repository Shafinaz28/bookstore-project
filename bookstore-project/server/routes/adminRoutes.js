const express = require("express");
const validate = require("../middleware/validate");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { statusSchema, roleSchema } = require("../validators/schemas");
const c = require("../controllers/adminController");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/orders", c.getOrders);
router.get("/orders/:id", c.getOrder);
router.patch("/orders/:id/status", validate(statusSchema), c.updateOrderStatus);
router.get("/users", c.getUsers);
router.patch("/users/:id/role", validate(roleSchema), c.updateUserRole);
router.get("/books", c.getBooks);
router.get("/messages", require("../controllers/contactController").getMessages);

module.exports = router;
