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
    <article className="group flex w-full flex-col bg-[#f7f7f6]">
      <div className="relative px-6 pt-5">
        <Link to={`/books/${book.id}`} className="mx-auto block max-w-44 transition duration-300 group-hover:-translate-y-1">
          <BookCover book={book} className="shadow-lg" />
        </Link>
        {soldOut ? (
          <span className="absolute left-2 top-2 rounded bg-slate-700 px-2 py-0.5 text-xs font-medium text-white">Sold out</span>
        ) : book.stock <= 5 && (
          <span className="absolute left-2 top-2 rounded bg-red-700 px-2 py-0.5 text-xs font-medium text-white">Only {book.stock} left</span>
        )}
      </div>
      <div className="flex flex-1 flex-col items-start p-4">
        <Link to={`/books/${book.id}`} className="line-clamp-2 text-sm font-medium leading-snug underline-offset-2 hover:underline">{book.title}</Link>
        <p className="mt-0.5 text-sm text-slate-600">{book.author}</p>
        <p className="mb-3 mt-1.5 font-bold">{money(book.price)}</p>
        <button onClick={handleAdd} disabled={soldOut || status === "adding"}
          className={`mt-auto flex w-full items-center justify-center gap-2 rounded border px-3 py-2 text-xs font-medium uppercase transition disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-transparent disabled:text-slate-500 ${
            status === "added" ? "border-green-700 bg-green-700 text-white" : "border-brand text-brand hover:bg-brand hover:text-white"}`}>
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          {soldOut ? "Sold out" : status === "adding" ? "Adding..." : status === "added" ? "Added" : "Add to cart"}
        </button>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>
    </article>
  );
}
