import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ChevronDown, Copy, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { selectUser } from "../features/auth/authSlice";
import AccountMenu from "./AccountMenu";
import CategoryMegaMenu from "./CategoryMegaMenu";
import MobileMenu from "./MobileMenu";
import { COMPARE, WISHLIST, useSavedList } from "../features/lists/savedLists";
import { openCart, selectCartCount } from "../features/cart/cartSlice";
import useCategories from "../features/books/useCategories";
import { money } from "../utils/format";
import { FREE_SHIPPING_FROM } from "../features/orders/pricing";

const STORE_NAME = "BookStore";
const TAGLINE = "Read More, Grow More";

export function Logo({ light = false }) {
  return (
    <Link to="/" className={`inline-block shrink-0 text-center ${light ? "text-white" : "text-forest"}`}>
      <span className="block font-serif text-3xl font-semibold leading-none tracking-tight xl:text-[2.6rem]">{STORE_NAME}</span>
      <span className={`mt-1.5 block text-[11px] font-medium tracking-[0.12em] ${light ? "text-white/70" : "text-ink/80"}`}>{TAGLINE}</span>
    </Link>
  );
}

// Header logo: one line, uppercase serif.
function HeaderLogo() {
  return (
    <Link to="/" className="shrink-0 font-serif text-2xl font-semibold uppercase leading-none tracking-[0.06em] text-forest sm:text-3xl">
      {STORE_NAME}
    </Link>
  );
}

// Thin one-line announcement strip; the × hides it for this visit.
function TopBar() {
  const [hidden, setHidden] = useState(() => sessionStorage.getItem("topbar-hidden") === "1");
  if (hidden) return null;
  const close = () => {
    sessionStorage.setItem("topbar-hidden", "1");
    setHidden(true);
  };
  return (
    <div className="relative bg-forest text-white">
      <p className="mx-auto max-w-7xl truncate px-10 py-2 text-center text-[11px] font-medium uppercase tracking-wide sm:text-xs">
        Free delivery from {money(FREE_SHIPPING_FROM)}
        <span className="hidden sm:inline"> · Cash on delivery · Delivery in 1–5 days</span>
      </p>
      <button onClick={close} aria-label="Close announcement" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:opacity-80">
        <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}

const categoryUrl = (name) => `/?category=${encodeURIComponent(name)}`;
// light = title-case links on the forest nav strip; otherwise uppercase dark links (mobile menu).
const navItem = (active, light = false) =>
  light
    ? `whitespace-nowrap py-1 text-[15px] underline-offset-8 decoration-1 hover:underline ${active ? "text-white underline" : "text-white/85 hover:text-white"}`
    : `whitespace-nowrap py-2 text-sm font-medium uppercase underline-offset-8 decoration-2 hover:underline ${active ? "text-forest underline" : "text-ink"}`;

// "Label ▾" on the nav strip: a square white list that drops from the bottom of the strip.
// items: [{ key, to, label, extra? }]
function NavDropdown({ label, items, active }) {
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
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className={`flex items-center gap-1.5 ${navItem(active, true)}`}>
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="fade-in absolute left-0 z-40 mt-4 max-h-[70vh] w-52 divide-y divide-slate-200 overflow-y-auto bg-white text-sm text-slate-600 shadow-lg">
          {items.map((it) => (
            <Link key={it.key} role="menuitem" to={it.to} onClick={() => setOpen(false)}
              className="flex justify-between px-4 py-3 hover:bg-forest/5 hover:text-forest">
              {it.label} {it.extra != null && <span className="text-slate-400">{it.extra}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// Search row that opens under the header; starts from the current URL.
function SearchBar({ params, categories, onClose }) {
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
    onClose();
  };

  return (
    <div className="fade-in border-t border-slate-200 bg-white">
      <form onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && onClose()} role="search"
        className="mx-auto flex max-w-3xl items-center px-4 py-4">
        <div className="flex min-w-0 flex-1 items-center rounded-full border border-slate-300 pl-5 focus-within:border-forest">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or author" aria-label="Search books"
            className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" />
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"
            className="hidden max-w-40 bg-transparent px-2 text-sm text-slate-600 outline-none sm:block">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
          <button className="m-1 rounded-full bg-forest px-5 py-2 text-sm font-medium text-white hover:opacity-90">Search</button>
        </div>
      </form>
    </div>
  );
}

const PAGES = [
  { key: "about", to: "/about", label: "About us" },
  { key: "blog", to: "/blog", label: "Blog" },
  { key: "faq", to: "/faq", label: "FAQ's" },
  { key: "contact", to: "/contact", label: "Contact us" },
];

const badge = "absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-forest px-1 text-[10px] font-bold text-white";
const iconButton ="relative flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-forest/5";

export default function Header() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const count = useSelector(selectCartCount);
  const wishlist = useSavedList(WISHLIST);
  const compare = useSavedList(COMPARE);
  const categories = useCategories();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  // Panels remember the page they were opened on, so moving to another page closes them.
  const here = pathname + search;
  const [panel, setPanel] = useState({ name: null, at: "" });
  const openPanel = panel.at === here ? panel.name : null;
  const toggle = (name) => setPanel({ name: openPanel === name ? null : name, at: here });
  const closePanel = () => setPanel({ name: null, at: "" });

  const home = pathname === "/";
  const links = [
    { label: "Home", to: "/", active: home && !search },
    { label: "Brands", to: "/brands", active: pathname === "/brands" || (home && params.has("publisher")) },
    { label: "Best Sellers", to: "/?sort=best_selling", active: home && params.get("sort") === "best_selling" },
  ];
  const [homeLink, ...otherLinks] = links;
  const navLink = (l, light = false) => (
    <Link key={l.label} to={l.to} aria-current={l.active ? "page" : undefined} className={navItem(l.active, light)}>{l.label}</Link>
  );

  return (
    <header className="border-b border-slate-200 bg-white">
      <TopBar />

      {/* Icons left · logo centre · icons right */}
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-6 lg:py-8">
        <div className="flex items-center gap-0.5 sm:gap-1.5">
          <button onClick={() => toggle("menu")} aria-label={openPanel === "menu" ? "Close menu" : "Open menu"} aria-expanded={openPanel === "menu"}
            className={`${iconButton} -ml-2 lg:hidden`}>
            {openPanel === "menu" ? <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" /> : <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          </button>
          <button onClick={() => (user ? dispatch(openCart()) : navigate("/login"))} className={iconButton} aria-label={`Open cart, ${count} items`}>
            <ShoppingBag className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            {count > 0 && (
              <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-forest px-1 text-[10px] font-bold text-white">{count}</span>
            )}
          </button>
          <Link to="/wishlist" aria-label={`Wishlist, ${wishlist.ids.length} books`} title="Wishlist" className={iconButton}>
            <Heart className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            {wishlist.ids.length > 0 && <span className={badge}>{wishlist.ids.length}</span>}
          </Link>
          <Link to="/compare" aria-label={`Compare, ${compare.ids.length} books`} title="Compare" className={`${iconButton} hidden sm:flex`}>
            <Copy className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            {compare.ids.length > 0 && <span className={badge}>{compare.ids.length}</span>}
          </Link>
        </div>

        <HeaderLogo />

        <div className="flex items-center justify-end gap-0.5 sm:gap-1.5">
          {user ? (
            <AccountMenu user={user} className={iconButton} />
          ) : (
            <Link to="/login" aria-label="Log in" title="Log in" className={iconButton}>
              <User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
          <button onClick={() => toggle("search")} aria-label="Search" aria-expanded={openPanel === "search"} className={iconButton}>
            <Search className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Full-width nav strip under the logo row */}
      <nav aria-label="Main" className="relative z-30 hidden bg-forest lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-8 px-4 py-4">
          {navLink(homeLink, true)}
          <CategoryMegaMenu categories={categories} buttonClass={navItem(home && params.has("category"), true)} />
          {otherLinks.map((l) => navLink(l, true))}
          <NavDropdown label="Pages" active={PAGES.some((p) => p.to === pathname)} items={PAGES} />
        </div>
      </nav>

      {openPanel === "search" && <SearchBar params={params} categories={categories} onClose={closePanel} />}

      {openPanel === "menu" && (
        <MobileMenu user={user} onClose={closePanel} items={[
          homeLink,
          { label: "Categories", active: home && params.has("category"), sub: [
            { key: "all", to: "/?all=1", label: "All books" },
            ...categories.map((c) => ({ key: c.name, to: categoryUrl(c.name), label: c.name, extra: c.count })),
          ] },
          ...otherLinks,
          { label: "Pages", active: PAGES.some((p) => p.to === pathname), sub: PAGES },
        ]} />
      )}
    </header>
  );
}
