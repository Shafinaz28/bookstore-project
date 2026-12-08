import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import BookCard from "../components/BookCard";

export default function Home() {
  const [params, setParams] = useSearchParams();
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
