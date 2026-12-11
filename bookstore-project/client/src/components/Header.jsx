import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { money } from "../utils/format";

const BookIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z" /><path d="M22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z" />
  </svg>
);
const CartIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" />
  </svg>
);

export default function Header() {
  const { user, logout } = useAuth();
  const { count, total, openCart } = useCart();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/?search=${encodeURIComponent(q.trim())}` : "/");
  };

  const navClass = ({ isActive }) =>
    `px-5 py-3 text-sm font-semibold text-white ${isActive ? "bg-brand-dark" : "hover:bg-brand-dark"}`;

  return (
    <header className="bg-white shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-4">
        <Link to="/" className="flex items-center gap-2 text-2xl font-bold">
          <span className="text-brand"><BookIcon /></span>
          <span><span className="text-brand">Book</span>Store</span>
        </Link>

        <form onSubmit={submit} className="order-3 flex min-w-60 flex-1 overflow-hidden rounded-full border border-slate-200 md:order-none">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or author"
            className="flex-1 bg-transparent px-5 py-2.5 text-sm outline-none" />
          <button className="bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark">Search</button>
        </form>

        <div className="ml-auto flex items-center gap-4 text-sm">
          {user ? (
            <>
              <span className="hidden sm:inline">Hi, <b>{user.name}</b></span>
              <button onClick={() => { logout(); navigate("/login"); }} className="font-semibold text-slate-500 hover:text-brand">Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="font-semibold hover:text-brand">Log in</Link>
              <Link to="/register" className="rounded-full border border-brand px-4 py-1.5 font-semibold text-brand hover:bg-brand hover:text-white">Sign up</Link>
            </>
          )}
          <button onClick={() => (user ? openCart() : navigate("/login"))} className="relative flex items-center gap-2" aria-label="Open cart">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200">
              <CartIcon />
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

      <nav className="bg-brand">
        <div className="mx-auto flex max-w-6xl flex-wrap px-4">
          <NavLink to="/" end className={navClass}>Home</NavLink>
          <NavLink to="/?all=1" className={() => navClass({ isActive: false })}>All books</NavLink>
          {user && <NavLink to="/orders" className={navClass}>My orders</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin/books" className={navClass}>Manage books</NavLink>}
        </div>
      </nav>
    </header>
  );
}
