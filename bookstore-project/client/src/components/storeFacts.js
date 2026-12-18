import { Lock, RotateCw, Send, Tag } from "lucide-react";
import { FREE_SHIPPING_FROM } from "../features/orders/pricing";
import { money } from "../utils/format";

// The promises shown under the home banner, in the footer and on About us. These are promises to customers: keep them true.
export const STORE_FACTS = [
  { icon: Send, title: "Free Shipping", text: `Order over ${money(FREE_SHIPPING_FROM)}` },
  { icon: Lock, title: "Secure Payment", text: "100% Secure Payment" },
  { icon: Tag, title: "Best Price", text: "Great Value on Every Book" },
  { icon: RotateCw, title: "Free Returns", text: "Within 30 Days Returns" },
];
