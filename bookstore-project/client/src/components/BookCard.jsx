import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import BookCover from "./BookCover";
import { useDispatch, useSelector } from "react-redux";
import { selectUser } from "../features/auth/authSlice";
import { addToCart, openCart } from "../features/cart/cartSlice";
import { money } from "../utils/format";

export default function BookCard({ book }) {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const navigate = useNavigate();
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const soldOut = book.stock <= 0;

  const handleAdd = async () => {
    if (!user) return navigate("/login");
    setStatus("adding");
    setError("");
    try {
      await dispatch(addToCart({ bookId: book.id, quantity: 1 })).unwrap();
      setStatus("added");
      dispatch(openCart());
      setTimeout(() => setStatus("idle"), 1500);
    } catch (err) {
      setError(err);
      setStatus("idle");
    }
  };

  return (
    <article className="group flex flex-col text-center">
      <div className="relative overflow-hidden rounded-md bg-slate-100 px-8 py-6 transition group-hover:bg-cream">
        <Link to={`/books/${book.id}`} className="block transition duration-300 group-hover:-translate-y-1">
          <BookCover book={book} className="shadow-xl" />
        </Link>
        {soldOut ? (
          <span className="absolute left-3 top-3 rounded-full bg-slate-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">Sold out</span>
        ) : book.stock <= 5 && (
          <span className="absolute left-3 top-3 rounded-full bg-red-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">Only {book.stock} left</span>
        )}
      </div>
      <div className="mt-3 flex flex-1 flex-col items-center">
        <p className="text-xs text-slate-500">{book.author}</p>
        <Link to={`/books/${book.id}`} className="mt-1 line-clamp-2 text-sm font-semibold leading-snug hover:text-brand">{book.title}</Link>
        <p className="mt-1 font-semibold text-brand">{money(book.price)}</p>
        <button onClick={handleAdd} disabled={soldOut || status === "adding"}
          className={`mt-3 flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-transparent disabled:text-slate-400 ${
            status === "added" ? "border border-green-600 bg-green-600 text-white" : "border border-brand text-brand hover:bg-brand hover:text-white"}`}>
          <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
          {soldOut ? "Sold out" : status === "adding" ? "Adding..." : status === "added" ? "Added" : "Add to cart"}
        </button>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>
    </article>
  );
}
