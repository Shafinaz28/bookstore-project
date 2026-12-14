import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchBookById, fetchRelatedBooks, selectCurrentBook, selectRelatedBooks } from "../features/books/booksSlice";
import BookCard from "../components/BookCard";
import BookCover from "../components/BookCover";
import { selectUser } from "../features/auth/authSlice";
import { addToCart } from "../features/cart/cartSlice";
import { money } from "../utils/format";

// Keyed on the id so quantity and messages reset when moving to another book.
export default function BookDetails() {
  const { id } = useParams();
  return <BookDetailsView key={id} id={id} />;
}

function Breadcrumbs({ book }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
      <Link to="/" className="hover:text-brand">Home</Link>
      <span>/</span>
      <Link to="/?all=1" className="hover:text-brand">Books</Link>
      {book.category && (
        <>
          <span>/</span>
          <Link to={`/?category=${encodeURIComponent(book.category)}`} className="hover:text-brand">{book.category}</Link>
        </>
      )}
      <span>/</span>
      <span aria-current="page" className="max-w-60 truncate font-semibold text-slate-700">{book.title}</span>
    </nav>
  );
}

function DetailsTable({ book }) {
  const rows = [
    ["Author", book.author && <Link to={`/?search=${encodeURIComponent(book.author)}`} className="text-brand hover:underline">{book.author}</Link>],
    ["Category", book.category && <Link to={`/?category=${encodeURIComponent(book.category)}`} className="text-brand hover:underline">{book.category}</Link>],
    ["Publisher", book.publisher],
    ["First published", book.published_year],
    ["Pages", book.pages],
    ["Language", book.language],
  ].filter(([, value]) => value);

  if (rows.length === 0) return null;
  return (
    <section className="mt-8 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="mb-4 font-serif text-2xl font-bold">Book details</h2>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2.5 text-sm">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function RelatedBooks({ book }) {
  const dispatch = useDispatch();
  const { forId, items } = useSelector(selectRelatedBooks);

  useEffect(() => {
    const request = dispatch(fetchRelatedBooks(book));
    return () => request.abort();
  }, [book, dispatch]);

  if (forId !== book.id || items.length === 0) return null;
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="font-serif text-2xl font-bold">You might also like</h2>
        {book.category && (
          <Link to={`/?category=${encodeURIComponent(book.category)}`} className="text-sm font-semibold text-brand hover:underline">
            More {book.category}
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((b) => <BookCard key={b.id} book={b} />)}
      </div>
    </section>
  );
}

function BookDetailsView({ id }) {
  const user = useSelector(selectUser);
  const navigate = useNavigate();

  const dispatch = useDispatch();
  const { book, status, error: loadError } = useSelector(selectCurrentBook);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const request = dispatch(fetchBookById(id));
    window.scrollTo(0, 0);
    return () => request.abort();
  }, [id, dispatch]);

  // Adds to the cart; with goToCart it then opens the cart page ("Buy now").
  const handleAdd = async (goToCart = false) => {
    if (!user) return navigate("/login");
    setMessage("");
    setError("");
    setAdding(true);
    try {
      await dispatch(addToCart({ bookId: book.id, quantity })).unwrap();
      if (goToCart) return navigate("/cart");
      setMessage(`${quantity} ${quantity === 1 ? "copy" : "copies"} added to your cart.`);
    } catch (err) {
      setError(err);
    } finally {
      setAdding(false);
    }
  };

  const stale = book && String(book.id) !== String(id);
  if (status === "idle" || status === "loading" || stale) return <p className="text-slate-500">Loading...</p>;
  if (!book) {
    return (
      <div className="rounded-lg bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <p className="font-serif text-2xl font-bold">{loadError || "Book not found"}</p>
        <Link to="/?all=1" className="mt-4 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">
          Browse all books
        </Link>
      </div>
    );
  }

  const soldOut = book.stock <= 0;
  const lowStock = !soldOut && book.stock <= 5;

  return (
    <div>
      <Breadcrumbs book={book} />

      <div className="grid gap-8 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200 md:grid-cols-[280px_1fr]">
        <div className="mx-auto w-full max-w-70">
          <BookCover book={book} />
        </div>
        <div>
          {book.category && (
            <Link to={`/?category=${encodeURIComponent(book.category)}`}
              className="text-sm font-semibold text-brand hover:underline">{book.category}</Link>
          )}
          <h1 className="font-serif text-4xl font-bold leading-tight">{book.title}</h1>
          <p className="mt-1 text-lg text-slate-500">
            by <Link to={`/?search=${encodeURIComponent(book.author)}`} className="hover:text-brand hover:underline">{book.author}</Link>
          </p>

          <p className="mt-5 text-3xl font-bold">{money(book.price)}</p>
          <p className={`mt-1 text-sm font-medium ${soldOut ? "text-red-600" : lowStock ? "text-amber-600" : "text-green-700"}`}>
            {soldOut ? "Sold out" : lowStock ? `Hurry, only ${book.stock} left` : `In stock (${book.stock} copies)`}
          </p>

          {book.description && <p className="mt-5 max-w-prose leading-relaxed text-slate-700">{book.description}</p>}

          {soldOut ? (
            <p className="mt-6 rounded bg-slate-100 p-3 text-sm text-slate-600">
              This book is out of stock right now. <Link to={`/?category=${encodeURIComponent(book.category || "")}&stock=1`} className="font-semibold text-brand underline">See similar books in stock</Link>
            </p>
          ) : (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border border-slate-300">
                  <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1}
                    className="h-10 w-10 text-lg disabled:opacity-30" aria-label="Decrease quantity">-</button>
                  <span className="w-8 text-center font-semibold" aria-live="polite">{quantity}</span>
                  <button onClick={() => setQuantity((q) => Math.min(book.stock, q + 1))} disabled={quantity >= book.stock}
                    className="h-10 w-10 text-lg disabled:opacity-30" aria-label="Increase quantity">+</button>
                </div>
                <button onClick={() => handleAdd(false)} disabled={adding}
                  className="rounded-full bg-brand px-8 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
                  {adding ? "Adding..." : "Add to cart"}
                </button>
                <button onClick={() => handleAdd(true)} disabled={adding}
                  className="rounded-full px-6 py-2.5 font-semibold ring-1 ring-ink hover:bg-ink hover:text-white disabled:opacity-50">
                  Buy now
                </button>
              </div>
              {quantity > 1 && (
                <p className="mt-2 text-sm text-slate-500">Total: <b className="text-slate-800">{money(book.price * quantity)}</b></p>
              )}
            </>
          )}

          {message && (
            <p className="mt-4 rounded bg-green-100 p-3 text-sm text-green-800">
              {message} <Link to="/cart" className="font-semibold underline">View cart</Link>
            </p>
          )}
          {error && <p className="mt-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
        </div>
      </div>

      <DetailsTable book={book} />
      <RelatedBooks book={book} />
    </div>
  );
}
