import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllBooks, fetchBooks, selectAllBooks, selectBookList, PAGE_SIZES, DEFAULT_PAGE_SIZE } from "../features/books/booksSlice";
import BookCard from "../components/BookCard";
import HomeLanding from "./HomeLanding";
import { money } from "../utils/format";

// Loads every book once into the store; the landing page and the category filter share it.
function useAllBooks() {
  const dispatch = useDispatch();
  const all = useSelector(selectAllBooks);
  useEffect(() => {
    if (all.status === "idle") dispatch(fetchAllBooks());
  }, [all.status, dispatch]);
  return all;
}

function Landing() {
  const { items: books, status, error } = useAllBooks();
  if (status === "idle" || status === "loading") return <p className="mx-auto max-w-7xl px-4 py-10 text-slate-500">Loading...</p>;
  if (status === "failed") return <p className="mx-auto my-10 max-w-7xl rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>;
  return <HomeLanding books={books} />;
}

function FilterPanel({ categories, category, min, max, inStock, update }) {
  const applyPrice = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    let lo = form.get("min").trim();
    let hi = form.get("max").trim();
    if (lo && hi && Number(lo) > Number(hi)) [lo, hi] = [hi, lo];
    update({ min: lo, max: hi });
  };
  const option = (active) =>
    `block w-full rounded-md px-3 py-1.5 text-left text-sm ${active ? "bg-ink font-semibold text-white" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <aside className="space-y-6 rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 md:sticky md:top-4 md:self-start">
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Category</h3>
        <button onClick={() => update({ category: "" })} className={option(!category)}>All categories</button>
        {categories.map(([name, n]) => (
          <button key={name} onClick={() => update({ category: name })} className={option(category === name)}>
            {name} <span className="opacity-60">({n})</span>
          </button>
        ))}
      </div>

      <form key={`${min}-${max}`} onSubmit={applyPrice}>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Price</h3>
        <div className="flex items-center gap-2">
          <input name="min" type="number" min="0" step="0.01" defaultValue={min} placeholder="Min" aria-label="Minimum price"
            className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm" />
          <span className="text-slate-400">–</span>
          <input name="max" type="number" min="0" step="0.01" defaultValue={max} placeholder="Max" aria-label="Maximum price"
            className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm" />
        </div>
        <button className="mt-2 w-full rounded-full bg-ink py-1.5 text-sm font-semibold text-white hover:opacity-90">Apply</button>
      </form>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={inStock} onChange={(e) => update({ stock: e.target.checked ? "1" : "" })}
          className="h-4 w-4 accent-brand" />
        In stock only
      </label>
    </aside>
  );
}

// Page numbers to show: first, last, and the current page with one on each side; gaps become "…".
function pageNumbers(current, total) {
  const pages = [];
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - current) <= 1) pages.push(n);
    else if (pages.at(-1) !== "…") pages.push("…");
  }
  return pages;
}

function Pagination({ page, totalPages, total, limit, onPage, onLimit }) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const btn = "flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-semibold";

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row">
      <p className="text-sm text-slate-500">
        Showing <b className="text-slate-800">{from}–{to}</b> of <b className="text-slate-800">{total}</b>
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"
            className={`${btn} ring-1 ring-slate-200 hover:ring-brand disabled:opacity-40 disabled:hover:ring-slate-200`}>&lsaquo; Prev</button>
          {pageNumbers(page, totalPages).map((n, i) =>
            n === "…" ? (
              <span key={`gap${i}`} className="px-1 text-slate-400">…</span>
            ) : (
              <button key={n} onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined}
                className={`${btn} ${n === page ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100"}`}>{n}</button>
            )
          )}
          <button disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page"
            className={`${btn} ring-1 ring-slate-200 hover:ring-brand disabled:opacity-40 disabled:hover:ring-slate-200`}>Next &rsaquo;</button>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-slate-500">
        Per page
        <select value={limit} onChange={(e) => onLimit(Number(e.target.value))}
          className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800">
          {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
    </nav>
  );
}

function BookList({ params, setParams }) {
  const dispatch = useDispatch();
  const { items: books, total, totalPages, status, error, page: loadedPage } = useSelector(selectBookList);
  const { items: allBooks } = useAllBooks();

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const min = params.get("min") || "";
  const max = params.get("max") || "";
  const inStock = params.get("stock") === "1";
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);
  const perPage = Number(params.get("per_page"));
  const limit = PAGE_SIZES.includes(perPage) ? perPage : DEFAULT_PAGE_SIZE;

  // The URL is the source of truth for filters, so links and the back button work.
  // Any change re-runs the thunk; the previous request is aborted.
  useEffect(() => {
    const request = dispatch(fetchBooks({ search, category, minPrice: min, maxPrice: max, inStock, sort, page, limit }));
    return () => request.abort();
  }, [dispatch, search, category, min, max, inStock, sort, page, limit]);

  // A page past the end (old link, or fewer results after a filter) jumps to the last page.
  useEffect(() => {
    if (status === "succeeded" && loadedPage === page && total > 0 && page > totalPages) {
      const next = new URLSearchParams(params);
      next.set("page", String(totalPages));
      setParams(next, { replace: true });
    }
  }, [status, loadedPage, page, total, totalPages, params, setParams]);

  const categories = useMemo(() => {
    const counts = {};
    allBooks.forEach((b) => b.category && (counts[b.category] = (counts[b.category] || 0) + 1));
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
  }, [allBooks]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.set("all", "1");
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const goToPage = (n) => {
    update({ page: n > 1 ? String(n) : "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Keep the first book of the current page in view when the page size changes.
  const changeLimit = (n) => {
    const firstIndex = (page - 1) * limit;
    const newPage = Math.floor(firstIndex / n) + 1;
    update({ per_page: n === DEFAULT_PAGE_SIZE ? "" : String(n), page: newPage > 1 ? String(newPage) : "" });
  };

  const active = [
    search && { label: `"${search}"`, clear: { search: "" } },
    category && { label: category, clear: { category: "" } },
    (min || max) && { label: min && max ? `${money(min)} – ${money(max)}` : min ? `From ${money(min)}` : `Up to ${money(max)}`, clear: { min: "", max: "" } },
    inStock && { label: "In stock", clear: { stock: "" } },
  ].filter(Boolean);

  const loading = status === "idle" || status === "loading";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Link to="/" className="mb-3 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; Home</Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">{search ? `Results for "${search}"` : category || "All books"}</h1>
          <p className="text-sm text-slate-500">{loading ? "Searching..." : `${total} ${total === 1 ? "book" : "books"}`}</p>
        </div>
        <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm" aria-label="Sort books">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="title">Title: A to Z</option>
        </select>
      </div>

      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <FilterPanel categories={categories} category={category} min={min} max={max} inStock={inStock} update={update} />

        <div>
          {active.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {active.map((f) => (
                <button key={f.label} onClick={() => update(f.clear)} aria-label={`Remove filter ${f.label}`}
                  className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-slate-200 hover:ring-brand">
                  {f.label} <span className="ml-1 text-slate-400">✕</span>
                </button>
              ))}
              <button onClick={() => setParams({ all: "1", ...(sort !== "newest" && { sort }), ...(limit !== DEFAULT_PAGE_SIZE && { per_page: String(limit) }) })}
                className="text-sm font-semibold text-brand hover:underline">Clear all</button>
            </div>
          )}

          {status === "failed" && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
          {loading && <p className="text-slate-500">Loading books...</p>}
          {status === "succeeded" && books.length === 0 && (
            <p className="rounded-lg bg-white p-8 text-center text-slate-500">
              No books match these filters. Try removing one, or search for a different title or author.
            </p>
          )}

          {!loading && (
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
              {books.map((book) => <BookCard key={book.id} book={book} />)}
            </div>
          )}

          {status === "succeeded" && total > 0 && (
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit}
              onPage={goToPage} onLimit={changeLimit} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [params, setParams] = useSearchParams();
  const browsing = ["search", "category", "sort", "page", "per_page", "all", "min", "max", "stock"].some((k) => params.get(k));
  return browsing ? <BookList params={params} setParams={setParams} /> : <Landing />;
}
