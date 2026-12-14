// Delivery address fields and their checks, shared by Checkout and the Profile page.
export const ADDRESS_FIELDS = [
  { name: "name", label: "Full name", autoComplete: "name", wide: true,
    check: (v) => v.trim().length >= 2 || "Enter the name for the delivery." },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", wide: true,
    check: (v) => /^\+?[\d\s()-]{7,20}$/.test(v.trim()) || "Enter a phone number (digits, spaces, + or -)." },
  { name: "address", label: "Street address", autoComplete: "street-address", wide: true,
    check: (v) => v.trim().length >= 5 || "Enter the street and house number." },
  { name: "city", label: "City", autoComplete: "address-level2",
    check: (v) => v.trim().length >= 2 || "Enter a city." },
  { name: "postalCode", label: "Postal code", autoComplete: "postal-code",
    check: (v) => /^[A-Za-z0-9 -]{3,10}$/.test(v.trim()) || "Enter a postal code." },
];

export const validateAddress = (form) =>
  Object.fromEntries(ADDRESS_FIELDS.map((f) => [f.name, f.check(form[f.name] || "")]).filter(([, r]) => r !== true));
