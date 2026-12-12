const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validate = require("../middleware/validate");
const { bookSchema } = require("../validators/schemas");

const {
  createBook,
  getBooks,
  getBookById,
  updateBook,
  deleteBook,
} = require("../controllers/bookController");

const router = express.Router();

// PUBLIC ROUTES
router.get("/", getBooks);
router.get("/:id", getBookById);

// ADMIN ONLY ROUTES
router.post("/", authMiddleware, adminMiddleware, validate(bookSchema), createBook);

router.put("/:id", authMiddleware, adminMiddleware, validate(bookSchema), updateBook);

router.delete("/:id", authMiddleware, adminMiddleware, deleteBook);

module.exports = router;