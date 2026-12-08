import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import BookCover from "../components/BookCover";
import { useCart } from "../context/CartContext";
import { money } from "../utils/format";

export default function Cart() {
  const { items, total, count, refresh } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const run = async (action, fallback) => {
    setError("");
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || `${fallback}: ${err.message}`);
    }
  };

  const changeQuantity = (item, q) =>
    q >= 1 && run(() => api.put(`/cart/${item.id}`, { quantity: q }), "Could not update");
  const removeItem = (item) => run(() => api.delete(`/cart/${item.id}`), "Could not remove");

  const checkout = async () => {
    setError("");
    setCheckingOut(true);
    try {
      const { data } = await api.post("/checkout");
      await refresh();
      navigate("/orders", { state: { placedOrderId: data.order.id } });
    } catch (err) {
      setError(err.response?.data?.message || `Checkout failed: ${err.message}`);
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div>
      <h1 className="mb-5 font-serif text-3xl font-bold">Your cart</h1>
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {items.length === 0 ? (
        <div className="rounded-lg bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
          <p className="mb-4 text-slate-500">Your cart is empty.</p>
          <Link to="/" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Find a book</Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <Link to={`/books/${item.book_id}`} className="w-16 shrink-0">
                  <BookCover book={item} className="shadow-none!" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/books/${item.book_id}`} className="font-serif text-lg font-semibold hover:text-brand">{item.title}</Link>
                  <p className="text-sm text-slate-500">{item.author}</p>
                  <p className="text-sm">{money(item.price)} each</p>
                  <button onClick={() => removeItem(item)} className="mt-1 text-sm font-semibold text-red-600">Remove</button>
                </div>
                <div className="flex items-center rounded-full border border-slate-300">
                  <button onClick={() => changeQuantity(item, item.quantity - 1)} className="h-9 w-9" aria-label="Decrease quantity">-</button>
                  <span className="w-7 text-center font-semibold">{item.quantity}</span>
                  <button onClick={() => changeQuantity(item, item.quantity + 1)} className="h-9 w-9" aria-label="Increase quantity">+</button>
                </div>
                <p className="w-24 text-right text-lg font-bold">{money(Number(item.price) * item.quantity)}</p>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-serif text-xl font-semibold">Order summary</h2>
            <div className="flex justify-between text-sm text-slate-600"><span>Items</span><span>{count}</span></div>
            <div className="mt-2 flex justify-between border-t pt-3 text-lg font-bold"><span>Total</span><span>{money(total)}</span></div>
            <button onClick={checkout} disabled={checkingOut}
              className="mt-4 w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
              {checkingOut ? "Placing order..." : "Place order"}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
