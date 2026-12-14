import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  clearCartError, removeCartItem, selectCart, selectCartCount, selectCartTotal,
} from "../features/cart/cartSlice";
import BookCover from "../components/BookCover";
import QuantityControl from "../components/QuantityControl";
import { FREE_SHIPPING_FROM } from "../features/orders/pricing";
import { money } from "../utils/format";

export default function Cart() {
  const dispatch = useDispatch();
  const { items, status, error, busyIds } = useSelector(selectCart);
  const count = useSelector(selectCartCount);
  const total = useSelector(selectCartTotal);

  useEffect(() => { dispatch(clearCartError()); }, [dispatch]);

  if (status === "idle" || (status === "loading" && items.length === 0)) return <p className="text-slate-500">Loading your cart...</p>;

  return (
    <div>
      <h1 className="mb-5 font-serif text-3xl font-bold">Your cart</h1>
      {error && <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {items.length === 0 ? (
        <div className="rounded-lg bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
          <p className="mb-4 text-slate-500">Your cart is empty.</p>
          <Link to="/?all=1" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Find a book</Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {items.map((item) => {
              const busy = busyIds.includes(item.id);
              return (
                <div key={item.id} className={`flex flex-wrap items-center gap-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:flex-nowrap ${busy ? "opacity-60" : ""}`}>
                  <Link to={`/books/${item.book_id}`} className="w-16 shrink-0">
                    <BookCover book={item} className="shadow-none!" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/books/${item.book_id}`} className="font-serif text-lg font-semibold hover:text-brand">{item.title}</Link>
                    <p className="text-sm text-slate-500">{item.author}</p>
                    <p className="text-sm">{money(item.price)} each</p>
                    {item.quantity >= item.stock && <p className="text-xs text-amber-600">Max available ({item.stock})</p>}
                    <button onClick={() => dispatch(removeCartItem(item.id))} disabled={busy}
                      className="mt-1 text-sm font-semibold text-red-600 disabled:opacity-50">Remove</button>
                  </div>
                  <QuantityControl item={item} disabled={busy} />
                  <p className="w-24 text-right text-lg font-bold">{money(Number(item.price) * item.quantity)}</p>
                </div>
              );
            })}
          </div>

          <aside className="h-fit rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-serif text-xl font-semibold">Order summary</h2>
            <div className="flex justify-between text-sm text-slate-600"><span>Items</span><span>{count}</span></div>
            <div className="mt-2 flex justify-between border-t pt-3 text-lg font-bold"><span>Subtotal</span><span>{money(total)}</span></div>
            <p className="mt-1 text-xs text-slate-500">
              {total >= FREE_SHIPPING_FROM ? "You get free standard delivery." : `Free standard delivery from ${money(FREE_SHIPPING_FROM)}.`} Delivery is chosen at checkout.
            </p>
            <Link to="/checkout" aria-disabled={busyIds.length > 0}
              className={`mt-4 block w-full rounded-full bg-brand py-3 text-center font-semibold text-white hover:bg-brand-dark ${busyIds.length > 0 ? "pointer-events-none opacity-50" : ""}`}>
              Proceed to checkout
            </Link>
            <Link to="/?all=1" className="mt-2 block text-center text-sm font-semibold text-slate-500 hover:text-brand">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
