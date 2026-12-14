import { useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { closeCart as closeCartAction, removeCartItem, selectCart, selectCartCount, selectCartTotal } from "../features/cart/cartSlice";
import BookCover from "./BookCover";
import QuantityControl from "./QuantityControl";
import { money } from "../utils/format";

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
        className="drawer-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="font-serif text-xl font-semibold">Your cart ({count})</h2>
          <button onClick={closeCart} aria-label="Close cart" className="flex h-9 w-9 items-center justify-center rounded-full text-2xl hover:bg-slate-100">&times;</button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-slate-500">Your cart is empty.</p>
            <Link to="/?all=1" onClick={closeCart} className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Browse books</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {error && <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
              {items.map((item) => (
                <div key={item.id} className={`flex gap-3 ${busyIds.includes(item.id) ? "opacity-60" : ""}`}>
                  <div className="w-14 shrink-0"><BookCover book={item} className="shadow-none!" /></div>
                  <div className="min-w-0 flex-1">
                    <Link to={`/books/${item.book_id}`} onClick={closeCart} className="font-serif font-semibold leading-tight hover:text-brand">{item.title}</Link>
                    <p className="text-sm text-slate-500">{money(item.price)}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <QuantityControl item={item} disabled={busyIds.includes(item.id)} small />
                      <button onClick={() => dispatch(removeCartItem(item.id))} disabled={busyIds.includes(item.id)}
                        className="text-xs font-semibold text-red-600 disabled:opacity-50">Remove</button>
                    </div>
                  </div>
                  <p className="font-bold">{money(Number(item.price) * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="border-t p-4">
              <div className="mb-3 flex justify-between text-lg font-bold"><span>Subtotal</span><span>{money(total)}</span></div>
              <Link to="/checkout" onClick={closeCart} className="block rounded-full bg-brand py-3 text-center font-semibold text-white hover:bg-brand-dark">
                Checkout
              </Link>
              <Link to="/cart" onClick={closeCart} className="mt-2 block text-center text-sm font-semibold text-brand hover:underline">View cart</Link>
              <button onClick={closeCart} className="mt-2 w-full py-2 text-sm font-semibold text-slate-500 hover:text-brand">Continue shopping</button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
