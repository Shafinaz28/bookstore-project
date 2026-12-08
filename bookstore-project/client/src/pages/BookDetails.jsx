import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import BookCover from "../components/BookCover";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { money } from "../utils/format";

export default function BookDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/books/${id}`);
        setBook(data.book);
      } catch (err) {
        setError(err.response?.data?.message || `Could not load book: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleAdd = async () => {
    if (!user) return navigate("/login");
    setMessage("");
    setError("");
    setAdding(true);
    try {
      await addToCart(book.id, quantity);
      setMessage(`${quantity} added to your cart.`);
    } catch (err) {
      setError(err.response?.data?.message || `Could not add to cart: ${err.message}`);
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;
  if (!book) return <p className="text-red-600">{error || "Book not found"}</p>;

  const soldOut = book.stock <= 0;

  return (
    <div>
      <Link to="/" className="mb-4 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; All books</Link>
      <div className="grid gap-8 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200 md:grid-cols-[280px_1fr]">
        <BookCover book={book} />
        <div>
          {book.category && <p className="text-sm font-semibold text-brand">{book.category}</p>}
          <h1 className="font-serif text-4xl font-bold leading-tight">{book.title}</h1>
          <p className="mt-1 text-lg text-slate-500">by {book.author}</p>
          <p className="mt-5 text-3xl font-bold">{money(book.price)}</p>
          <p className={`mt-1 text-sm font-medium ${soldOut ? "text-red-600" : "text-green-700"}`}>
            {soldOut ? "Sold out" : `${book.stock} copies in stock`}
          </p>
          {book.description && <p className="mt-5 max-w-prose leading-relaxed text-slate-700">{book.description}</p>}

          {!soldOut && (
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-full border border-slate-300">
                <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-10 w-10 text-lg" aria-label="Decrease quantity">-</button>
                <span className="w-8 text-center font-semibold">{quantity}</span>
                <button onClick={() => setQuantity((q) => Math.min(book.stock, q + 1))} className="h-10 w-10 text-lg" aria-label="Increase quantity">+</button>
              </div>
              <button onClick={handleAdd} disabled={adding}
                className="rounded-full bg-brand px-8 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
                {adding ? "Adding..." : "Add to cart"}
              </button>
            </div>
          )}

          {message && (
            <p className="mt-4 rounded bg-green-100 p-3 text-sm text-green-800">
              {message} <Link to="/cart" className="font-semibold underline">View cart</Link>
            </p>
          )}
          {error && <p className="mt-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
        </div>
      </div>
    </div>
  );
}
