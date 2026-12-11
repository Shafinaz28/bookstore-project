import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import BookCard from "../components/BookCard";
import BookCover, { coverColor } from "../components/BookCover";

function Shelf({ title, subtitle, to, books }) {
  if (books.length === 0) return null;
  return (
    <section className="mb-12">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        <Link to={to} className="text-sm font-semibold text-brand hover:underline">View all</Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {books.map((b) => <BookCard key={b.id} book={b} />)}
      </div>
    </section>
  );
}

function Landing() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/books", { params: { limit: 100 } })
      .then(({ data }) => setBooks(data.books))
      .catch((err) => setError(err.response?.data?.message || `Could not load books: ${err.message}`))
      .finally(() => setLoading(false));
  }, []);

  const newest = books.slice(0, 4);
  const categories = useMemo(() => {
    const counts = {};
    books.forEach((b) => b.category && (counts[b.category] = (counts[b.category] || 0) + 1));
    return Object.entries(counts);
  }, [books]);
  const bestValue = [...books].filter((b) => b.stock > 0)
    .sort((a, b) => Number(a.price) - Number(b.price)).slice(0, 4);
  const almostGone = books.filter((b) => b.stock > 0 && b.stock <= 5).slice(0, 4);

  if (loading) return <p className="text-slate-500">Loading...</p>;
  if (error) return <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>;

  return (
    <div>
      <section className="mb-12 overflow-hidden rounded-2xl bg-ink text-white">
        <div className="grid items-center gap-6 p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="mb-3 inline-block rounded-full bg-brand px-3 py-1 text-xs font-bold uppercase tracking-wide">Fresh on the shelves</p>
            <h1 className="font-serif text-4xl font-bold leading-tight md:text-5xl">Find your next favourite book</h1>
            <p className="mt-4 max-w-md text-white/75">
              Browse {books.length} titles across {categories.length} categories, add them to your cart and order in minutes.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/?all=1" className="rounded-full bg-brand px-6 py-3 font-semibold hover:bg-brand-dark">Shop all books</Link>
              {categories[0] && (
                <Link to={`/?category=${encodeURIComponent(categories[0][0])}`}
                  className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">
                  {categories[0][0]}
                </Link>
              )}
            </div>
          </div>
          <div className="relative mx-auto hidden h-72 w-96 md:block">
            {newest.slice(0, 3).map((b, i) => (
              <Link key={b.id} to={`/books/${b.id}`} className="absolute w-36 transition hover:z-10 hover:scale-105"
                style={{ left: i * 100, top: i === 1 ? 0 : 28, transform: `rotate(${(i - 1) * 7}deg)` }}>
                <BookCover book={b} className="shadow-2xl!" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 font-serif text-2xl font-bold">Shop by category</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map(([name, n]) => (
              <Link key={name} to={`/?category=${encodeURIComponent(name)}`}
                className="rounded-xl p-5 text-white transition hover:-translate-y-0.5 hover:shadow-lg"
                style={{ background: coverColor(name) }}>
                <p className="font-serif text-xl font-semibold">{name}</p>
                <p className="mt-6 text-sm text-white/75">{n} {n === 1 ? "book" : "books"}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Shelf title="New arrivals" subtitle="The latest additions to our shelves" to="/?all=1" books={newest} />
      <Shelf title="Best value" subtitle="Great reads at the lowest prices" to="/?sort=price_asc" books={bestValue} />
      <Shelf title="Almost gone" subtitle="Only a few copies left" to="/?all=1" books={almostGone} />
    </div>
  );
}

function BookList({ params, setParams }) {
  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const page = Number(params.get("page") || 1);

  const [books, setBooks] = useState([]);
  const [pagination, setPagination] = useState({ totalBooks: 0, totalPages: 1 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.set("all", "1");
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  useEffect(() => {
    api.get("/books", { params: { limit: 100 } })
      .then(({ data }) => setCategories([...new Set(data.books.map((b) => b.category).filter(Boolean))]))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/books", { params: { search, category, sort, page, limit: 12 } });
        setBooks(data.books);
        setPagination(data.pagination);
      } catch (err) {
        setError(err.response?.data?.message || `Could not load books: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [search, category, sort, page]);

  const chip = (active) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ${active ? "bg-ink text-white ring-ink" : "bg-white text-slate-600 ring-slate-200 hover:ring-brand"}`;

  return (
    <div>
      <Link to="/" className="mb-3 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; Home</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">{search ? `Results for "${search}"` : category || "All books"}</h1>
          <p className="text-sm text-slate-500">{pagination.totalBooks} {pagination.totalBooks === 1 ? "book" : "books"}</p>
        </div>
        <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm" aria-label="Sort books">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <button onClick={() => update({ category: "" })} className={chip(!category)}>All</button>
        {categories.map((c) => (
          <button key={c} onClick={() => update({ category: c })} className={chip(category === c)}>{c}</button>
        ))}
      </div>

      {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-slate-500">Loading books...</p>}
      {!loading && !error && books.length === 0 && (
        <p className="rounded-lg bg-white p-8 text-center text-slate-500">
          No books match your search. Try a different title, author or category.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {books.map((book) => <BookCard key={book.id} book={book} />)}
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-sm">
          <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}
            className="rounded-full border px-4 py-2 font-semibold disabled:opacity-40">Previous</button>
          <span>Page {page} of {pagination.totalPages}</span>
          <button disabled={page >= pagination.totalPages} onClick={() => update({ page: String(page + 1) })}
            className="rounded-full border px-4 py-2 font-semibold disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [params, setParams] = useSearchParams();
  const browsing = ["search", "category", "sort", "page", "all"].some((k) => params.get(k));
  return browsing ? <BookList params={params} setParams={setParams} /> : <Landing />;
}
