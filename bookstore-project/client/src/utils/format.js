// Change the currency here to change it everywhere: ₹1,234.50 (Indian digit grouping).
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const money = (n) => inr.format(Number(n || 0));

// Picture file name for a category: "Business & Money" → "business-money" (public/images/categories/business-money.jpg).
export const categorySlug = (name) => name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Whole % off when the book has an original price (MRP) above its price, else 0.
export const discountPercent = (book) =>
  book.mrp > book.price ? Math.round((1 - book.price / book.mrp) * 100) : 0;
