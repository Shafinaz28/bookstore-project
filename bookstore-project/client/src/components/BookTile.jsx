import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Heart, Search, ShoppingBag } from "lucide-react";
import BookCover from "./BookCover";
import QuickView from "./QuickView";
import useAddToCart from "../features/cart/useAddToCart";
import { COMPARE, WISHLIST, useSavedList } from "../features/lists/savedLists";
import { discountPercent, money } from "../utils/format";

// Round action button with a dark label that slides out to its left on hover.
function Action({ label, onClick, disabled, on, children }) {
  return (
    <div className="group/act relative flex items-center">
      <span className="pointer-events-none absolute right-full mr-2 whitespace-nowrap bg-ink/80 px-2 py-1 text-[11px] text-white opacity-0 transition group-hover/act:opacity-100" aria-hidden="true">
        {label}
      </span>
      <button onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={on}
        className={`flex h-9 w-9 items-center justify-center rounded-full text-white shadow-md transition hover:scale-110 disabled:opacity-50 ${on ? "bg-ink" : "bg-brand"}`}>
        {children}
      </button>
    </div>
  );
}

// Tall cover with a corner badge, then author, title and price, centred. Used in the home page sections and book lists.
// Hovering (or tabbing into) the tile fades the cover and shows Compare, Quick view, Add to cart and Wishlist buttons.
export default function BookTile({ book: b }) {
  const [quick, setQuick] = useState(false);
  const { add, status, error } = useAddToCart();
  const wishlist = useSavedList(WISHLIST);
  const compare = useSavedList(COMPARE);
  const off = discountPercent(b);
  const soldOut = b.stock <= 0;
  const badge = soldOut ? "Sold out" : off ? `${off}%` : b.stock <= 5 ? `Only ${b.stock} left` : null;

  return (
    <div className="group text-center">
      <div className="relative overflow-hidden">
        <Link to={`/books/${b.id}`} className="block">
          <BookCover book={b} className="aspect-2/3! rounded-none! shadow-none!" />
          <span className="absolute inset-0 bg-white/0 transition duration-300 group-hover:bg-white/35" aria-hidden="true" />
        </Link>
        {badge && (
          <span className={`absolute left-2 top-2 px-1.5 py-0.5 text-[10px] font-bold text-white ${soldOut ? "bg-slate-700" : "bg-red-700"}`}>{badge}</span>
        )}
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 translate-x-14 flex-col gap-2 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100">
          <Action label={compare.has(b.id) ? "Remove from compare" : "Add to compare"} on={compare.has(b.id)} onClick={() => compare.toggle(b.id)}>
            <Copy className="h-4 w-4" aria-hidden="true" />
          </Action>
          <Action label="Quick view" onClick={() => setQuick(true)}>
            <Search className="h-4 w-4" aria-hidden="true" />
          </Action>
          <Action label={soldOut ? "Sold out" : status === "added" ? "Added to cart" : "Add to cart"} disabled={soldOut || status === "adding"} onClick={() => add(b)}>
            {status === "added" ? <Check className="h-4 w-4" aria-hidden="true" /> : <ShoppingBag className="h-4 w-4" aria-hidden="true" />}
          </Action>
          <Action label={wishlist.has(b.id) ? "Remove from wishlist" : "Add to wishlist"} on={wishlist.has(b.id)} onClick={() => wishlist.toggle(b.id)}>
            <Heart className={`h-4 w-4 ${wishlist.has(b.id) ? "fill-white" : ""}`} aria-hidden="true" />
          </Action>
        </div>
      </div>
      <p className="mt-3 text-[11px] uppercase tracking-wide text-slate-500">{b.author}</p>
      <Link to={`/books/${b.id}`} className="mt-1 line-clamp-2 block font-serif text-sm font-bold transition group-hover:text-brand">{b.title}</Link>
      <p className="mt-1 text-xs text-slate-600">
        {money(b.price)}
        {off > 0 && <s className="ml-1.5 text-slate-400">{money(b.mrp)}</s>}
      </p>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {quick && <QuickView book={b} onClose={() => setQuick(false)} />}
    </div>
  );
}
