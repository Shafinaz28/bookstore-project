const Stripe = require("stripe");

// null when STRIPE_SECRET_KEY isn't set: the shop then works without the "Pay now by card" option.
// STRIPE_API_HOST/PORT/PROTOCOL are only for pointing tests at a fake Stripe server.
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      maxNetworkRetries: 2,
      ...(process.env.STRIPE_API_HOST && {
        host: process.env.STRIPE_API_HOST,
        port: Number(process.env.STRIPE_API_PORT) || 443,
        protocol: process.env.STRIPE_API_PROTOCOL || "https",
      }),
    })
  : null;

module.exports = stripe;
