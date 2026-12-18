const { z } = require("zod");

const email = z.string().trim().toLowerCase().email("Please enter a valid email address");
const password = z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long");
const id = z.coerce.number({ message: "Valid book is required" }).int().positive("Valid book is required");

// ---- auth & account ----
const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email,
  password,
});
const loginSchema = z.object({ email, password: z.string().min(1, "Password is required") });
const forgotSchema = z.object({ email });
const resetSchema = z.object({ token: z.string().regex(/^[0-9a-f]{64}$/, "This reset link is invalid."), password });
const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email,
  currentPassword: z.string().max(72).optional(),
});
const passwordChangeSchema = z.object({ currentPassword: z.string().min(1, "Enter your current password"), newPassword: password });

const address = z.object({
  name: z.string().trim().min(2, "Enter the name for the delivery.").max(100),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, "Enter a phone number (digits, spaces, + or -)."),
  address: z.string().trim().min(5, "Enter the street and house number.").max(255),
  city: z.string().trim().min(2, "Enter a city.").max(100),
  postalCode: z.string().trim().regex(/^[A-Za-z0-9 -]{3,10}$/, "Enter a postal code."),
});
const addressSchema = z.object({ address });

// ---- contact form ----
const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  email,
  phone: z.string().trim().max(30).regex(/^[0-9+()\-\s]*$/, "Please enter a valid phone number.").optional().transform((v) => v || null),
  message: z.string().trim().min(5, "Please write a short message.").max(2000, "Please keep your message under 2000 characters."),
});

// ---- books ----
const optionalInt = (min, max) => z.union([z.literal(""), z.null(), z.coerce.number().int().min(min).max(max)])
  .optional().transform((v) => (v === "" || v == null ? null : v));
const optionalPrice = z.union([z.literal(""), z.null(), z.coerce.number().positive("Original price must be greater than 0").max(1000000)])
  .optional().transform((v) => (v === "" || v == null ? null : v));
const optionalText = (max) => z.string().trim().max(max).optional().nullable().transform((v) => v || null);

const bookSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  author: z.string().trim().min(1, "Author is required").max(150),
  description: optionalText(5000),
  price: z.coerce.number().positive("Price must be greater than 0").max(1000000),
  mrp: optionalPrice,
  stock: z.coerce.number().int("Stock must be a whole number").min(0, "Stock cannot be negative").max(1000000),
  category: optionalText(100),
  image_url: optionalText(2000).refine((v) => v == null || /^https?:\/\//i.test(v), "Image link must start with http:// or https://"),
  publisher: optionalText(150),
  pages: optionalInt(1, 100000),
  language: optionalText(50),
  published_year: optionalInt(0, 3000),
});
const bookPatchSchema = bookSchema.partial();

const bookQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(100).optional().default(""),
  publisher: z.string().trim().max(150).optional().default(""),
  minPrice: z.coerce.number().min(0, "Invalid minimum price").optional(),
  maxPrice: z.coerce.number().min(0, "Invalid maximum price").optional(),
  inStock: z.enum(["true", "false", "1", "0"]).optional().transform((v) => v === "true" || v === "1"),
  sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "title", "best_selling"], { message: "Invalid sort option" }).optional().default("newest"),
  page: z.coerce.number().int().min(1, "Page must be 1 or more").optional().default(1),
  limit: z.coerce.number().int().min(1).max(100, "Limit must be between 1 and 100").optional().default(12),
});

// ---- cart & orders ----
const cartAddSchema = z.object({
  bookId: id,
  quantity: z.coerce.number().int().positive("Quantity must be at least 1").max(100, "You can order at most 100 copies of a book.").optional().default(1),
});
const cartUpdateSchema = z.object({ quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(100, "You can order at most 100 copies of a book.") });

const orderSchema = z.object({
  shipping: address,
  shippingMethod: z.enum(["standard", "express"], { message: "Please choose a delivery option." }),
  paymentMethod: z.enum(["card", "cod", "card_on_delivery"], { message: "Please choose a payment method." }),
  note: z.string().trim().max(500, "Please keep your instructions under 500 characters.").optional().transform((v) => v || null),
});

// ---- admin ----
const statusSchema = z.object({ status: z.enum(["shipped", "delivered", "cancelled"], { message: "Unknown status." }) });
const roleSchema = z.object({ role: z.enum(["admin", "customer"], { message: "Unknown role." }) });

module.exports = {
  contactSchema,
  registerSchema, loginSchema, forgotSchema, resetSchema, profileSchema, passwordChangeSchema, addressSchema,
  bookSchema, bookPatchSchema, bookQuerySchema, cartAddSchema, cartUpdateSchema, orderSchema, statusSchema, roleSchema,
};
