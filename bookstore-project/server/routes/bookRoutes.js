const express = require("express");
const validate = require("../middleware/validate");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { bookSchema, bookPatchSchema, bookQuerySchema } = require("../validators/schemas");
const c = require("../controllers/bookController");

const router = express.Router();

// Public
router.get("/", validate(bookQuerySchema, "query"), c.getBooks);
router.get("/categories", c.getCategories);
router.get("/publishers", c.getPublishers);
router.get("/:id", c.getBookById);
router.get("/:id/related", c.getRelated);

// Admin only
router.post("/", requireAuth, requireAdmin, validate(bookSchema), c.createBook);
router.put("/:id", requireAuth, requireAdmin, validate(bookSchema), c.updateBook);
router.patch("/:id", requireAuth, requireAdmin, validate(bookPatchSchema), c.updateBook);
router.delete("/:id", requireAuth, requireAdmin, c.deleteBook);

module.exports = router;
