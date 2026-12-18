import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, X } from "lucide-react";
import BookCover from "./BookCover";
import useAddToCart from "../features/cart/useAddToCart";
import { discountPercent, money } from "../utils/format";

// A book's key details in a pop-up, with Add to cart and a link to the full page.
export default function QuickView({ book: b, onClose }) {
  const { add, status, error } = useAddToCart();
  const off = discountPercent(b);
  const soldOut = b.stock <= 0;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={b.title}>
      <div className="fade-in absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="fade-in relative grid max-h-[90vh] w-full max-w-3xl gap-6 overflow-y-auto bg-white p-6 text-left shadow-2xl sm:grid-cols-[220px_1fr]">
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 p-1 text-slate-500 hover:text-ink"><X className="h-5 w-5" /></button>
        <BookCover book={b} className="aspect-2/3! rounded-none!" />
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">{b.author}</p>
          <h2 className="mt-1 font-serif text-2xl font-bold">{b.title}</h2>
          <p className="mt-3 text-lg font-semibold">
            {money(b.price)}
            {off > 0 && <><s className="ml-2 text-sm font-normal text-slate-400">{money(b.mrp)}</s> <span className="ml-1 text-sm text-red-700">{off}% off</span></>}
          </p>
          <p className={`mt-1 text-sm font-semibold ${soldOut ? "text-slate-500" : "text-green-700"}`}>{soldOut ? "Sold out" : b.stock <= 5 ? `Only ${b.stock} left` : "In stock"}</p>
          {b.description && <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-slate-600">{b.description}</p>}
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-slate-500">
            {b.category && <><dt>Category</dt><dd className="text-ink">{b.category}</dd></>}
            {b.publisher && <><dt>Publisher</dt><dd className="text-ink">{b.publisher}</dd></>}
            {b.pages && <><dt>Pages</dt><dd className="text-ink">{b.pages}</dd></>}
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button onClick={() => add(b)} disabled={soldOut || status === "adding"}
              className={`flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${status === "added" ? "bg-green-700" : "bg-brand hover:bg-brand-dark"}`}>
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {soldOut ? "Sold out" : status === "adding" ? "Adding..." : status === "added" ? "Added" : "Add to cart"}
            </button>
            <Link to={`/books/${b.id}`} onClick={onClose} className="text-sm font-semibold text-brand underline-offset-4 hover:underline">View full details</Link>
          </div>
          {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
