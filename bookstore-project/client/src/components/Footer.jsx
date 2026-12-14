import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Clock, Headphones } from "lucide-react";
import { selectUser } from "../features/auth/authSlice";
import useCategories from "../features/books/useCategories";
import { FREE_SHIPPING_FROM } from "../features/orders/pricing";
import { money } from "../utils/format";
import { Logo } from "./Header";

function Column({ title, children }) {
  return (
    <div>
      <p className="mb-4 font-semibold text-white">{title}</p>
      <ul className="space-y-2">{children}</ul>
    </div>
  );
}

const link = "hover:text-brand";

export default function Footer() {
  const user = useSelector(selectUser);
  const categories = useCategories();

  return (
    <footer className="mt-16 bg-night text-sm text-white/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.2fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs leading-relaxed">
            Your online bookshop. Browse the shelves, add books to your cart and get them delivered to your door.
          </p>
        </div>

        <Column title="Need Help">
          <li className="flex gap-2"><Headphones className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" /> Track any order from My Orders</li>
          <li className="flex gap-2"><Clock className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" /> Delivery in 1–5 days</li>
          <li>Free standard delivery from {money(FREE_SHIPPING_FROM)}</li>
        </Column>

        <Column title="Information">
          <li><Link to="/orders" className={link}>Order Tracking</Link></li>
          <li><Link to="/cart" className={link}>Shopping Cart</Link></li>
          <li><Link to="/?all=1" className={link}>All Books</Link></li>
        </Column>

        <Column title="Quick Links">
          {user ? (
            <li><Link to="/profile" className={link}>My Account</Link></li>
          ) : (
            <>
              <li><Link to="/login" className={link}>Log in</Link></li>
              <li><Link to="/register" className={link}>Sign up</Link></li>
            </>
          )}
          <li><Link to="/orders" className={link}>My Orders</Link></li>
          <li><Link to="/?sort=price_asc" className={link}>Best Value</Link></li>
        </Column>

        <Column title="Categories">
          {categories.slice(0, 6).map((c) => (
            <li key={c.name}><Link to={`/?category=${encodeURIComponent(c.name)}`} className={link}>{c.name}</Link></li>
          ))}
        </Column>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-xs">&copy; {new Date().getFullYear()} BookStore. All rights reserved.</p>
    </footer>
  );
}
