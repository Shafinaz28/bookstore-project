const express = require("express");
const validate = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const { profileSchema, passwordChangeSchema, addressSchema } = require("../validators/schemas");
const c = require("../controllers/userController");

const router = express.Router();
router.use(requireAuth);

router.patch("/me", validate(profileSchema), c.updateMe);
router.patch("/me/password", validate(passwordChangeSchema), c.changePassword);
router.put("/me/address", validate(addressSchema), c.saveAddress);
router.delete("/me/address", c.deleteAddress);

module.exports = router;
