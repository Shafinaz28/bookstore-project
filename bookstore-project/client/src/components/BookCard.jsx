import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BookCover from "./BookCover";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { money } from "../utils/format";

export default function BookCard({ book }) {
  const { user } = useAuth();
  const { addToCart, openCart } = useCart();
  const navigate = useNavigate();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const soldOut = book.stock <= 0;

  const handleAdd = async () => {
    if (!user) return navigate("/login");
    setStatus("adding");
    setError("");
    try {
      await addToCart(book.id, 1);
      setStatus("added");
      openCart();
      setTimeout(() => setStatus("idle"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Could not add to cart");
      setStatus("idle");
    }
  };

  return (
    <article className="group flex flex-col rounded-lg bg-white p-3 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/books/${book.id}`}><BookCover book={book} /></Link>
      <div className="mt-3 flex flex-1 flex-col">
        {book.category && <p className="text-xs font-semibold text-brand">{book.category}</p>}
        <Link to={`/books/${book.id}`} className="font-serif text-lg font-semibold leading-snug hover:text-brand">{book.title}</Link>
        <p className="text-sm text-slate-500">{book.author}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p className="text-xl font-bold">{money(book.price)}</p>
          <p className={`text-xs font-medium ${soldOut ? "text-red-600" : book.stock <= 5 ? "text-amber-600" : "text-slate-500"}`}>
            {soldOut ? "Sold out" : book.stock <= 5 ? `Only ${book.stock} left` : "In stock"}
          </p>
        </div>
        <button onClick={handleAdd} disabled={soldOut || status === "adding"}
          className={`mt-3 rounded-full py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-slate-300 ${status === "added" ? "bg-green-600" : "bg-brand hover:bg-brand-dark"}`}>
          {status === "adding" ? "Adding..." : status === "added" ? "Added to cart" : "Add to cart"}
        </button>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>
    </article>
  );
}
