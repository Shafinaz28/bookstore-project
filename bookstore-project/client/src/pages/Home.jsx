import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { fetchAllBooks, fetchBooks, selectAllBooks, selectBookList, PAGE_SIZES, DEFAULT_PAGE_SIZE } from "../features/books/booksSlice";
import api from "../api/axios";
import BookTile from "../components/BookTile";
import BookCover from "../components/BookCover";
import PageBanner from "../components/PageBanner";
import HomeLanding from "./HomeLanding";
import { discountPercent, money } from "../utils/format";

// Loads every book once into the store; the landing page and the filter counts share it.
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

// A filter group with a heading that opens and closes it.
function FilterGroup({ title, children, startOpen = true }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="border-t border-slate-200 py-4">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between font-serif text-sm font-bold">
        {title}
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && <div className="mt-3 space-y-2">{children}</div>}
    </div>
  );
}

function Check({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-600 hover:text-ink">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3.5 w-3.5 accent-brand" />
      <span>{children}</span>
    </label>
  );
}

// Long lists show the first 8 with a "Show more" link.
function CheckList({ items, selected, onPick }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 8);
  return (
    <>
      {shown.map(([name, n]) => (
        <Check key={name} checked={selected === name} onChange={() => onPick(selected === name ? "" : name)}>
          {name} <span className="text-slate-400">({n})</span>
        </Check>
      ))}
      {items.length > 8 && (
        <button onClick={() => setAll((a) => !a)} className="text-xs font-semibold text-brand hover:underline">
          {all ? "Show less" : `Show ${items.length - 8} more`}
        </button>
      )}
    </>
  );
}

const countBy = (books, key) => {
  const counts = {};
  books.forEach((b) => b[key] && (counts[b[key]] = (counts[b[key]] || 0) + 1));
  return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
};

// The top-selling books, one at a time with arrows.
function BestSellerWidget() {
  const [books, setBooks] = useState([]);
  const [i, setI] = useState(0);
  useEffect(() => {
    let alive = true;
    api.get("/books", { params: { sort: "best_selling", inStock: true, limit: 5 } })
      .then((res) => alive && setBooks(res.data.books))
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (books.length === 0) return null;
  const book = books[i % books.length];
  const arrow = "flex h-7 w-7 items-center justify-center bg-brand/80 text-white hover:bg-brand disabled:opacity-40";

  return (
    <div className="mt-8">
      <h3 className="font-serif text-sm font-bold">Best Seller</h3>
      <div key={book.id} className="fade-in mt-4"><BookTile book={book} /></div>
      {books.length > 1 && (
        <div className="mt-4 flex justify-center gap-1">
          <button onClick={() => setI((n) => (n - 1 + books.length) % books.length)} aria-label="Previous best seller" className={arrow}><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => setI((n) => (n + 1) % books.length)} aria-label="Next best seller" className={arrow}><ChevronRight className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
}

function Filters({ allBooks, category, publisher, min, max, inStock, update }) {
  const categories = useMemo(() => countBy(allBooks, "category"), [allBooks]);
  const publishers = useMemo(() => countBy(allBooks, "publisher"), [allBooks]);
  const inStockCount = allBooks.filter((b) => b.stock > 0).length;

  const applyPrice = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    let lo = form.get("min").trim();
    let hi = form.get("max").trim();
    if (lo && hi && Number(lo) > Number(hi)) [lo, hi] = [hi, lo];
    update({ min: lo, max: hi });
  };
  const input = "w-full border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-brand";

  return (
    <div>
      <p className="pb-3 font-serif text-sm font-bold">Filter</p>
      <FilterGroup title="Availability">
        <Check checked={inStock} onChange={(e) => update({ stock: e.target.checked ? "1" : "" })}>
          In stock <span className="text-slate-400">({inStockCount})</span>
        </Check>
      </FilterGroup>
      <FilterGroup title="Category">
        <CheckList items={categories} selected={category} onPick={(v) => update({ category: v })} />
      </FilterGroup>
      <FilterGroup title="Price">
        <form key={`${min}-${max}`} onSubmit={applyPrice}>
          <div className="flex items-center gap-2">
            <input name="min" type="number" min="0" step="1" defaultValue={min} placeholder="₹ Min" aria-label="Minimum price" className={input} />
            <span className="text-slate-400">–</span>
            <input name="max" type="number" min="0" step="1" defaultValue={max} placeholder="₹ Max" aria-label="Maximum price" className={input} />
          </div>
          <button className="mt-2 w-full bg-ink py-1.5 text-xs font-semibold text-white hover:bg-black">Apply</button>
        </form>
      </FilterGroup>
      {publishers.length > 0 && (
        <FilterGroup title="Brand">
          <CheckList items={publishers} selected={publisher} onPick={(v) => update({ publisher: v })} />
        </FilterGroup>
      )}
    </div>
  );
}

// One book per row: cover, details and price.
function BookRowItem({ book: b }) {
  const off = discountPercent(b);
  return (
    <li className="flex gap-5 border-b border-slate-200 pb-6">
      <Link to={`/books/${b.id}`} className="w-28 shrink-0 sm:w-36"><BookCover book={b} className="aspect-2/3! rounded-none! shadow-none!" /></Link>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-slate-500">{b.author}</p>
        <Link to={`/books/${b.id}`} className="mt-1 block font-serif text-lg font-bold hover:text-brand">{b.title}</Link>
        <p className="mt-1 text-sm">
          {money(b.price)}
          {off > 0 && <><s className="ml-2 text-slate-400">{money(b.mrp)}</s> <span className="ml-1 text-xs font-bold text-red-700">{off}% off</span></>}
        </p>
        {b.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-500">{b.description}</p>}
        <p className={`mt-3 text-xs font-semibold ${b.stock > 0 ? "text-green-700" : "text-slate-500"}`}>{b.stock > 0 ? "In stock" : "Sold out"}</p>
        <Link to={`/books/${b.id}`} className="mt-3 inline-block bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark">View Book</Link>
      </div>
    </li>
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

// "You've viewed 12 of 30 products" with a bar, then page buttons.
function Pagination({ page, totalPages, total, limit, onPage }) {
  const seen = Math.min(page * limit, total);
  const btn = "flex h-8 min-w-8 items-center justify-center px-2 text-xs font-semibold";
  return (
    <nav aria-label="Pagination" className="mt-12 flex flex-col items-center gap-4">
      <p className="text-xs text-slate-500">You've viewed {seen} of {total} products</p>
      <div className="h-0.5 w-48 bg-slate-200"><div className="h-full bg-brand" style={{ width: `${(seen / total) * 100}%` }} /></div>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" className={`${btn} ring-1 ring-slate-200 hover:ring-brand disabled:opacity-40`}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          {pageNumbers(page, totalPages).map((n, i) =>
            n === "…" ? <span key={`gap${i}`} className="px-1 text-slate-400">…</span> : (
              <button key={n} onClick={() => onPage(n)} aria-current={n === page ? "page" : undefined}
                className={`${btn} ${n === page ? "bg-brand text-white" : "text-slate-600 ring-1 ring-slate-200 hover:ring-brand"}`}>{n}</button>
            ),
          )}
          <button disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page" className={`${btn} ring-1 ring-slate-200 hover:ring-brand disabled:opacity-40`}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </nav>
  );
}

const SORTS = [
  ["newest", "Newest first"], ["best_selling", "Best sellers"], ["oldest", "Oldest first"],
  ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["title", "Title: A to Z"],
];

function BookList({ params, setParams }) {
  const dispatch = useDispatch();
  const { items: books, total, totalPages, status, error, page: loadedPage } = useSelector(selectBookList);
  const { items: allBooks } = useAllBooks();
  const [view, setView] = useState(() => localStorage.getItem("book-view") || "grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const publisher = params.get("publisher") || "";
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
    const request = dispatch(fetchBooks({ search, category, publisher, minPrice: min, maxPrice: max, inStock, sort, page, limit }));
    return () => request.abort();
  }, [dispatch, search, category, publisher, min, max, inStock, sort, page, limit]);

  // A page past the end (old link, or fewer results after a filter) jumps to the last page.
  useEffect(() => {
    if (status === "succeeded" && loadedPage === page && total > 0 && page > totalPages) {
      const next = new URLSearchParams(params);
      next.set("page", String(totalPages));
      setParams(next, { replace: true });
    }
  }, [status, loadedPage, page, total, totalPages, params, setParams]);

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
  const changeView = (v) => {
    setView(v);
    localStorage.setItem("book-view", v);
  };

  const active = [
    search && { label: `"${search}"`, clear: { search: "" } },
    category && { label: category, clear: { category: "" } },
    publisher && { label: publisher, clear: { publisher: "" } },
    (min || max) && { label: min && max ? `${money(min)} – ${money(max)}` : min ? `From ${money(min)}` : `Up to ${money(max)}`, clear: { min: "", max: "" } },
    inStock && { label: "In stock", clear: { stock: "" } },
  ].filter(Boolean);

  const loading = status === "idle" || status === "loading";
  const title = search ? `Results for "${search}"` : category || publisher || (sort === "best_selling" ? "Best Sellers" : "All Books");
  const viewBtn = (active) => `flex h-7 w-7 items-center justify-center ${active ? "bg-brand text-white" : "text-slate-500 hover:text-ink"}`;

  return (
    <div>
      <PageBanner title="Collection" crumb={title} />

      <div className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-10 text-center font-serif text-3xl font-bold">{title}</h2>

        <div className="grid gap-10 md:grid-cols-[200px_1fr]">
          <aside>
            <button onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}
              className="flex w-full items-center justify-center gap-2 border border-slate-200 py-2 text-sm font-semibold md:hidden">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> {filtersOpen ? "Hide filters" : "Show filters"}
            </button>
            <div className={`${filtersOpen ? "mt-4 block" : "hidden"} md:block`}>
              <Filters allBooks={allBooks} category={category} publisher={publisher} min={min} max={max} inStock={inStock} update={update} />
              <BestSellerWidget />
            </div>
          </aside>

          <div>
            {/* Toolbar: view switch, sort, count */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1" role="group" aria-label="View">
                <button onClick={() => changeView("grid")} aria-pressed={view === "grid"} aria-label="Grid view" className={viewBtn(view === "grid")}><LayoutGrid className="h-4 w-4" /></button>
                <button onClick={() => changeView("list")} aria-pressed={view === "list"} aria-label="List view" className={viewBtn(view === "list")}><List className="h-4 w-4" /></button>
              </div>
              <div className="flex items-center gap-4">
                <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })} aria-label="Sort books"
                  className="bg-ink px-3 py-1.5 text-xs font-semibold text-white outline-none">
                  {SORTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                </select>
                <p className="text-xs text-slate-600">{loading ? "Searching..." : `${total} ${total === 1 ? "product" : "products"}`}</p>
              </div>
            </div>

            {active.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                {active.map((f) => (
                  <button key={f.label} onClick={() => update(f.clear)} aria-label={`Remove filter ${f.label}`}
                    className="bg-slate-100 px-3 py-1 text-xs hover:bg-slate-200">
                    {f.label} <span className="ml-1 text-slate-400">✕</span>
                  </button>
                ))}
                <button onClick={() => setParams({ all: "1", ...(sort !== "newest" && { sort }) })}
                  className="text-xs font-semibold text-brand hover:underline">Clear all</button>
              </div>
            )}

            {status === "failed" && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
            {loading && <p className="text-slate-500">Loading books...</p>}
            {status === "succeeded" && books.length === 0 && (
              <p className="bg-slate-50 p-8 text-center text-sm text-slate-500">
                {category && active.length === 1
                  ? `Nothing in ${category} yet. Please check back soon, or browse all books.`
                  : "No books match these filters. Try removing one, or search for a different title or author."}
              </p>
            )}

            {!loading && (view === "grid" ? (
              <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
                {books.map((b) => <li key={b.id}><BookTile book={b} /></li>)}
              </ul>
            ) : (
              <ul className="space-y-6">
                {books.map((b) => <BookRowItem key={b.id} book={b} />)}
              </ul>
            ))}

            {status === "succeeded" && total > 0 && (
              <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPage={goToPage} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [params, setParams] = useSearchParams();
  const browsing = ["search", "category", "publisher", "sort", "page", "per_page", "all", "min", "max", "stock"].some((k) => params.get(k));
  return browsing ? <BookList params={params} setParams={setParams} /> : <Landing />;
}
