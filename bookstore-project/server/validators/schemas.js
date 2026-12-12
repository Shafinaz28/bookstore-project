const { z } = require("zod");

const email = z.string().trim().toLowerCase().email("Please enter a valid email address");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email,
  password: z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long"),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

const bookSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  author: z.string().trim().min(1, "Author is required").max(150),
  description: z.string().trim().max(5000).optional().default(""),
  price: z.coerce.number().positive("Price must be greater than 0").max(1000000),
  stock: z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative").max(1000000),
  category: z.string().trim().max(100).optional().default(""),
  image_url: z
    .string().trim().max(2000).optional().default("")
    .refine((v) => v === "" || /^https?:\/\//i.test(v), "Image link must start with http:// or https://"),
});

const cartAddSchema = z.object({
  book_id: z.coerce.number().int().positive("Valid book is required"),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1").max(100),
});

const cartUpdateSchema = z.object({
  quantity: z.coerce.number().int().positive("Quantity must be at least 1").max(100),
});

module.exports = { registerSchema, loginSchema, bookSchema, cartAddSchema, cartUpdateSchema };