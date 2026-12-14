// Change the currency here to change it everywhere: ₹1,234.50 (Indian digit grouping).
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
export const money = (n) => inr.format(Number(n || 0));
