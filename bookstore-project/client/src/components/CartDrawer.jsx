import { useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { closeCart as closeCartAction, removeCartItem, selectCart, selectCartCount, selectCartTotal, updateCartItem } from "../features/cart/cartSlice";
import BookCover from "./BookCover";
import CartNote from "./CartNote";
import { discountPercent, money } from "../utils/format";

// Square − [n] + control and a bin icon for one cart line.
function LineControls({ item, busy }) {
  const dispatch = useDispatch();
  const box = "flex h-8 w-8 items-center justify-center hover:bg-slate-100 disabled:opacity-30";
  return (
    <div className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex items-center border border-ink">
        <button disabled={busy || item.quantity <= 1} onClick={() => dispatch(updateCartItem({ id: item.id, quantity: item.quantity - 1 }))}
          aria-label={`Decrease quantity of ${item.title}`} className={box}><Minus className="h-3.5 w-3.5" /></button>
        <span className="flex h-8 w-12 items-center justify-center border-x border-ink text-sm" aria-live="polite">{item.quantity}</span>
        <button disabled={busy || item.quantity >= item.stock} onClick={() => dispatch(updateCartItem({ id: item.id, quantity: item.quantity + 1 }))}
          aria-label={`Increase quantity of ${item.title}`} className={box}><Plus className="h-3.5 w-3.5" /></button>
      </div>
      <button disabled={busy} onClick={() => dispatch(removeCartItem(item.id))} aria-label={`Remove ${item.title}`}
        className="p-1 text-ink hover:text-red-700 disabled:opacity-30"><Trash2 className="h-5 w-5" /></button>
    </div>
  );
}

export default function CartDrawer() {
  const dispatch = useDispatch();
  const { items, isOpen, error, busyIds } = useSelector(selectCart);
  const count = useSelector(selectCartCount);
  const total = useSelector(selectCartTotal);
  const closeCart = useCallback(() => dispatch(closeCartAction()), [dispatch]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div onClick={closeCart} className="fade-in absolute inset-0 bg-black/40" />
      <aside role="dialog" aria-modal="true" aria-label="Shopping cart"
        className="drawer-in absolute right-0 top-0 flex h-full w-[88%] max-w-md flex-col bg-white shadow-xl sm:w-full">
        <div className="mx-4 flex items-center justify-between border-b border-slate-200 py-5">
          <h2 className="font-serif text-2xl">Your cart <span className="text-base text-slate-500">({count})</span></h2>
          <button onClick={closeCart} aria-label="Close cart" className="p-1 hover:text-brand"><X className="h-7 w-7" strokeWidth={1.5} /></button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-slate-500">Your cart is empty.</p>
            <Link to="/?all=1" onClick={closeCart} className="bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Browse books</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4">
              {error && <p role="alert" className="mt-4 bg-red-50 p-2 text-sm text-red-700">{error}</p>}
              {items.map((item) => {
                const busy = busyIds.includes(item.id);
                const off = discountPercent(item);
                const details = [
                  item.category && ["Category", item.category],
                  item.language && ["Language", item.language],
                  item.published_year && ["Published", item.published_year],
                ].filter(Boolean);
                return (
                  <div key={item.id} className={`flex gap-5 border-b border-slate-200 py-6 ${busy ? "opacity-60" : ""}`}>
                    <Link to={`/books/${item.book_id}`} onClick={closeCart} className="w-20 shrink-0 sm:w-24">
                      <BookCover book={item} className="aspect-2/3! rounded-none! shadow-none!" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider">{item.author}</p>
                      <Link to={`/books/${item.book_id}`} onClick={closeCart} className="mt-1 block font-serif text-lg leading-snug hover:text-brand">{item.title}</Link>
                      {details.length > 0 && (
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {details.map(([label, value], i) => (
                            <span key={label}><b className="font-semibold text-ink">{label}:</b> {value}{i < details.length - 1 ? ", " : ""}</span>
                          ))}
                        </p>
                      )}
                      <p className="mt-3 text-sm">
                        {off > 0 && <s className="mr-2 text-xs text-slate-400">{money(item.mrp)}</s>}
                        <span className="text-slate-700">{money(item.price)}</span>
                      </p>
                      <LineControls item={item} busy={busy} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-4 pb-4">
              <div className="border-b border-slate-200 py-4"><CartNote /></div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-serif text-sm font-bold">Subtotal</span>
                <span className="text-lg font-bold">{money(total)} <span className="text-sm">INR</span></span>
              </div>
              <p className="mt-2 text-sm text-slate-600">Shipping calculated at checkout</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link to="/cart" onClick={closeCart} className="bg-brand py-3 text-center text-sm font-semibold text-white hover:bg-brand-dark">View Cart</Link>
                <Link to="/checkout" onClick={closeCart} className="bg-brand py-3 text-center text-sm font-semibold text-white hover:bg-brand-dark">Check Out</Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
