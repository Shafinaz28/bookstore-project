
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Search,
  ShoppingCart,
  Heart,
  Shuffle,
  Menu,
  X,
  ChevronDown,
  Home,
  Phone,
  User,
  Headphones,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/shop?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`);
  };

  const handleLogout = () => {
    logout();
    setMobileMenu(false);
    navigate("/login");
  };

  return (
    <header className="w-full bg-white">

      {/* TOP BAR */}
      <div className="hidden border-b border-gray-200 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 text-sm text-gray-500">

          <div className="flex gap-3">
            <Link to="/help" className="hover:text-orange-500">Help</Link>
            <span>/</span>
            <Link to="/support" className="hover:text-orange-500">Support</Link>
            <span>/</span>
            <Link to="/contact" className="hover:text-orange-500">Contact</Link>
          </div>

          <div className="flex items-center gap-2">
            <Phone size={10} />
            <span>Call Us: +789 245 2171</span>
          </div>

          <div className="flex items-center gap-5">
            <button className="flex items-center gap-1">
              IND <ChevronDown size={13} />
            </button>

            <button className="flex items-center gap-1">
              English <ChevronDown size={13} />
            </button>

            {user ? (
              <Link to="/dashboard" className="flex items-center gap-2 hover:text-orange-500">
                <Home size={16} />
                My Dashboard
                <ChevronDown size={13} />
              </Link>
            ) : (
              <Link to="/login" className="flex items-center gap-2 hover:text-orange-500">
                <User size={16} />
                My Account
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-6">

        {/* LOGO */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <BookOpen size={43} className="text-orange-600" />
          <span className="text-3xl font-extrabold tracking-tight text-orange-500">
            Book<span className="text-gray-800">Store</span>
          </span>
        </Link>

        {/* SEARCH BAR */}
        <form
          onSubmit={handleSearch}
          className="hidden h-14 flex-1 overflow-hidden rounded-full border border-gray-200 md:flex"
        >
          <input
            type="text"
            placeholder="Search Looking For?"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 px-5 text-sm outline-none"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-36 border-l border-gray-200 bg-white px-3 text-sm outline-none"
          >
            <option>All Categories</option>
            <option>Fiction</option>
            <option>Education</option>
            <option>Technology</option>
            <option>Business</option>
            <option>Children</option>
          </select>

          <button
            type="submit"
            className="flex w-28 items-center justify-center rounded-full bg-orange-500 text-white transition hover:bg-orange-600"
          >
            <Search size={22} />
          </button>
        </form>

        {/* ACTION ICONS */}
        <div className="hidden items-center gap-4 lg:flex">

          <Link
            to="/compare"
            title="Compare"
            className="rounded-full border border-gray-200 p-3 text-gray-600 transition hover:bg-orange-500 hover:text-white"
          >
            <Shuffle size={19} />
          </Link>

          <Link
            to="/wishlist"
            title="Wishlist"
            className="rounded-full border border-gray-200 p-3 text-gray-600 transition hover:bg-orange-500 hover:text-white"
          >
            <Heart size={20} />
          </Link>

          <Link
            to="/cart"
            title="Shopping Cart"
            className="rounded-full border border-gray-200 p-3 text-gray-600 transition hover:bg-orange-500 hover:text-white"
          >
            <ShoppingCart size={20} />
          </Link>

          <span className="whitespace-nowrap text-sm font-medium text-gray-800">
            $0.00
          </span>
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          onClick={() => setMobileMenu(!mobileMenu)}
          className="rounded-lg bg-orange-500 p-2 text-white md:hidden"
          aria-label="Toggle menu"
        >
          {mobileMenu ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* MOBILE SEARCH */}
      <div className="px-5 pb-4 md:hidden">
        <form onSubmit={handleSearch} className="flex overflow-hidden rounded-full border border-gray-200">
          <input
            type="text"
            placeholder="Search books..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 px-4 py-3 text-sm outline-none"
          />
          <button type="submit" className="bg-orange-500 px-5 text-white">
            <Search size={20} />
          </button>
        </form>
      </div>

      {/* BOTTOM NAVIGATION */}
      <div className="hidden bg-orange-500 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5">

          <Link
            to="/shop"
            className="flex items-center gap-2 bg-orange-600 px-5 py-5 text-lg font-semibold text-white hover:bg-orange-700"
          >
            <Menu size={23} />
            All Categories
          </Link>

          <nav className="flex items-center gap-8 text-sm font-semibold text-white">

            <Link to="/" className="hover:text-gray-900">
              Home
            </Link>

            <Link to="/shop" className="hover:text-gray-900">
              Shop
            </Link>

            <Link to="/books" className="hover:text-gray-900">
              Books
            </Link>

            <Link to="/about" className="flex items-center gap-1 hover:text-gray-900">
              Pages <ChevronDown size={15} />
            </Link>

            <Link to="/contact" className="hover:text-gray-900">
              Contact
            </Link>
          </nav>

          <a
            href="tel:+7892452171"
            className="flex items-center gap-2 rounded-full bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700"
          >
            <Phone size={17} />
            +7892452171
          </a>
        </div>
      </div>

      {/* MOBILE NAVIGATION */}
      {mobileMenu && (
        <div className="border-t border-gray-200 bg-white px-5 py-5 shadow-lg md:hidden">

          <div className="flex flex-col gap-5 font-medium text-gray-700">

            <Link to="/" onClick={() => setMobileMenu(false)}>Home</Link>
            <Link to="/shop" onClick={() => setMobileMenu(false)}>All Categories / Shop</Link>
            <Link to="/books" onClick={() => setMobileMenu(false)}>Books</Link>
            <Link to="/about" onClick={() => setMobileMenu(false)}>About</Link>
            <Link to="/contact" onClick={() => setMobileMenu(false)}>Contact</Link>
            <Link to="/wishlist" onClick={() => setMobileMenu(false)}>Wishlist</Link>
            <Link to="/cart" onClick={() => setMobileMenu(false)}>Cart</Link>

            {user ? (
              <>
                <Link to="/dashboard" onClick={() => setMobileMenu(false)}>
                  My Dashboard
                </Link>
                <button onClick={handleLogout} className="text-left text-red-500">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenu(false)}>Login</Link>
                <Link to="/register" onClick={() => setMobileMenu(false)}>Register</Link>
              </>
            )}

            <a href="tel:+7892452171" className="flex items-center gap-2 text-orange-600">
              <Phone size={18} /> +789 245 2171
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
