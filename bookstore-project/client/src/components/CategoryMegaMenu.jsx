import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ChevronDown } from "lucide-react";
import { fetchAllBooks, selectAllBooks } from "../features/books/booksSlice";
import BookCover from "./BookCover";
import Photo from "./Photo";
import { categorySlug } from "../utils/format";

const TILES = 4;
const categoryUrl = (name) => `/?category=${encodeURIComponent(name)}`;

// "Categories ▾" on the nav strip. Hovering (or keyboard focus) opens a wide panel under the strip;
// clicking "Categories" itself goes to the page with every book. The panel shows picture tiles for the biggest
// categories (the category photo, else the cover of its newest book) with a black name bar,
// then every category as a link. The parent <nav> must be `relative`.
export default function CategoryMegaMenu({ categories, buttonClass }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const timer = useRef(null);
  // A short delay before closing lets the pointer cross the gap between the link and the panel.
  const show = () => { clearTimeout(timer.current); setOpen(true); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 150); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const dispatch = useDispatch();
  const all = useSelector(selectAllBooks);

  useEffect(() => {
    if (!open) return;
    if (all.status === "idle") dispatch(fetchAllBooks());
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, all.status, dispatch]);

  // Newest book of each category (books arrive newest first).
  const newestIn = useMemo(() => {
    const map = {};
    all.items.forEach((b) => b.category && !map[b.category] && (map[b.category] = b));
    return map;
  }, [all.items]);
  const tiles = [...categories].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, TILES);
  const close = () => { clearTimeout(timer.current); setOpen(false); };

  return (
    <div ref={ref} onMouseEnter={show} onMouseLeave={hide} onFocus={show}
      onBlur={(e) => !ref.current.contains(e.relatedTarget) && hide()}>
      <Link to="/?all=1" onClick={close} aria-haspopup="true" aria-expanded={open} className={`flex items-center gap-1.5 ${buttonClass}`}>
        Categories
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </Link>

      {open && (
        <div className="fade-in absolute inset-x-0 top-full z-40 border-t border-slate-200 bg-white shadow-xl">
          <div className="mx-auto max-w-6xl px-6 py-6">
            <ul className="grid grid-cols-4 gap-5">
              {tiles.map(({ name }) => {
                const book = newestIn[name];
                const cover = book
                  ? <BookCover book={book} className="h-full! rounded-none! shadow-none!" />
                  : <div className="h-full bg-cream" />;
                return (
                  <li key={name}>
                    <Link to={categoryUrl(name)} onClick={close} className="group block">
                      <div className="aspect-2/3 overflow-hidden">
                        <div className="h-full transition duration-300 group-hover:scale-105">
                          <Photo src={`/images/categories/${categorySlug(name)}.jpg`} alt="" className="h-full w-full object-cover" fallback={cover} />
                        </div>
                      </div>
                      <p className="bg-ink py-2 text-center text-sm text-white group-hover:bg-brand">{name}</p>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-sm">
              <Link to="/?all=1" onClick={close} className="font-semibold text-brand hover:underline">All books</Link>
              {categories.map((c) => (
                <Link key={c.name} to={categoryUrl(c.name)} onClick={close} className="text-slate-600 hover:text-brand">
                  {c.name} <span className="text-slate-400">({c.count})</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
