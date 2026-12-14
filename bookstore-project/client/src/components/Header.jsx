import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { BookOpen, ChevronDown, Headphones, LayoutGrid, Search, ShoppingCart, User } from "lucide-react";
import { selectUser } from "../features/auth/authSlice";
import AccountMenu from "./AccountMenu";
import { openCart, selectCartCount, selectCartTotal } from "../features/cart/cartSlice";
import useCategories from "../features/books/useCategories";
import { money } from "../utils/format";
import { FREE_SHIPPING_FROM } from "../features/orders/pricing";

export function Logo({ light = false }) {
  return (
    <Link to="/" className={`flex items-center gap-2 text-2xl font-bold ${light ? "text-white" : "text-ink"}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
        <BookOpen className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="font-serif">Book<span className="text-brand">Store</span></span>
    </Link>
  );
}

// Orange "Categories" pill that opens a list of every category.
function CategoryMenu({ categories }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className="flex w-56 items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">
        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        Categories
        <ChevronDown className={`ml-auto h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 z-40 mt-2 w-56 overflow-hidden rounded-xl bg-white py-2 text-sm shadow-lg ring-1 ring-slate-200">
          <Link role="menuitem" to="/?all=1" onClick={() => setOpen(false)} className="block px-5 py-2 font-semibold hover:bg-cream hover:text-brand">
            All books
          </Link>
          {categories.map((c) => (
            <Link key={c.name} role="menuitem" to={`/?category=${encodeURIComponent(c.name)}`} onClick={() => setOpen(false)}
              className="flex justify-between px-5 py-2 hover:bg-cream hover:text-brand">
              {c.name} <span className="text-slate-400">{c.count}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// Search box with a category picker; starts from the current URL.
function SearchBar({ params, categories }) {
  const navigate = useNavigate();
  const [q, setQ] = useState(params.get("search") || "");
  const [cat, setCat] = useState(params.get("category") || "");

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (q.trim()) next.set("search", q.trim());
    if (cat) next.set("category", cat);
    if (![...next.keys()].length) next.set("all", "1");
    navigate(`/?${next}`);
  };

return (
    <form onSubmit={submit} role="search"
      className="order-3 flex w-full items-center rounded-full bg-slate-100 pl-5 md:order-none md:mx-6 md:w-auto md:flex-1">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products..." aria-label="Search books"
        className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" />
      <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"
        className="hidden max-w-36 bg-transparent px-2 text-xs font-medium text-slate-600 outline-none sm:block">
        <option value="">All category</option>
        {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
      </select>
      <button aria-label="Search" className="m-1 flex h-9 w-14 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-dark">
        <Search className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
);
}

export default function Header() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const count = useSelector(selectCartCount);
  const total = useSelector(selectCartTotal);
  const categories = useCategories();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const navClass = ({ isActive }) =>
    `px-4 py-2 text-sm font-semibold transition ${isActive ? "text-brand" : "text-ink hover:text-brand"}`;

  return (
    <header className="bg-white">
      {/* Top bar */}
      <div className="border-b border-slate-200 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2">
          <div className="flex gap-4">
            <Link to="/?all=1" className="hover:text-brand">Shop</Link>
            <Link to={user ? "/profile" : "/login"} className="hover:text-brand">My Account</Link>
            <Link to="/orders" className="hover:text-brand">Order Tracking</Link>
          </div>
          <p className="hidden sm:block">Free standard delivery on orders from {money(FREE_SHIPPING_FROM)}</p>
        </div>
      </div>

      {/* Logo, search, account, cart */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-4">
        <Logo />

        <SearchBar key={`${params.get("search")}|${params.get("category")}`} params={params} categories={categories} />

        <div className="ml-auto flex items-center gap-3 text-sm">
          {user ? (
            <AccountMenu user={user} />
          ) : (
            <Link to="/login" className="flex items-center gap-2 font-medium hover:text-brand">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200">
                <User className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="hidden sm:inline">Log in</span>
            </Link>
          )}
          <button onClick={() => (user ? dispatch(openCart()) : navigate("/login"))} className="flex items-center gap-2" aria-label={`Open cart, ${count} items`}>
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200">
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-white">
                  {count}
                </span>
              )}
            </span>
            <span className="hidden font-semibold sm:inline">{money(total)}</span>
          </button>
        </div>
      </div>

      {/* Navigation row */}
      <nav className="border-y border-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2">
          <CategoryMenu categories={categories} />
          <div className="flex flex-wrap md:ml-10">
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink to="/?all=1" className={() => navClass({ isActive: false })}>Shop</NavLink>
            {user && <NavLink to="/orders" className={navClass}>My Orders</NavLink>}
            {!user && <NavLink to="/register" className={navClass}>Sign up</NavLink>}
            {user?.role === "admin" && <NavLink to="/admin" className={navClass}>Admin</NavLink>}
          </div>
          <Link to="/orders" className="group ml-auto hidden items-center gap-2 lg:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white">
              <Headphones className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold group-hover:text-brand">Need help?</span>
              <span className="block text-[11px] text-slate-500">Track your order</span>
            </span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
