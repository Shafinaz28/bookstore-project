import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { BookOpen, Mail } from "lucide-react";
import { selectUser } from "../features/auth/authSlice";
import useCategories from "../features/books/useCategories";
import { STORE_FACTS } from "./storeFacts";
import { Logo } from "./Header";
import Photo from "./Photo";

const YEAR = new Date().getFullYear();

function Column({ title, links }) {
  return (
    <div>
      <p className="mb-3 font-semibold uppercase">{title}</p>
      <ul className="space-y-1.5">
        {links.map(([label, to]) => <li key={label}><Link to={to} className="underline-offset-4 hover:underline">{label}</Link></li>)}
      </ul>
    </div>
  );
}

// Email box for visitors: carries the address over to the sign-up page.
function JoinStrip() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const submit = (e) => {
    e.preventDefault();
    navigate("/register", { state: { email } });
    window.scrollTo(0, 0);
  };
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 lg:flex-row lg:items-center lg:gap-10">
      <div className="flex items-center gap-5">
        <Mail className="h-10 w-10 shrink-0" strokeWidth={1.25} aria-hidden="true" />
        <div>
          <p className="font-semibold uppercase">Love books? So do we!</p>
          <p className="text-sm">Create a free account to order books and track your deliveries.</p>
        </div>
      </div>
      <form onSubmit={submit} className="flex flex-1">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email address" aria-label="Email address"
          className="min-w-0 flex-1 rounded-l border border-slate-200 bg-white px-4 py-3 text-sm" />
        <button className="rounded-r bg-brand px-6 text-sm font-medium uppercase text-white hover:bg-brand-dark">Sign up</button>
      </form>
      <Photo src="/images/footer-books.png" className="hidden h-20 w-auto lg:block" />
    </div>
  );
}

export default function Footer() {
  const user = useSelector(selectUser);
  const categories = useCategories();
  const { pathname } = useLocation();
  const showJoin = !user && !["/login", "/register"].includes(pathname);

  return (
    <footer className="mt-16 bg-[#f8f7f5] text-sm">
      {showJoin && <JoinStrip />}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-4 py-8 md:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.4fr]">
        <div className="col-span-2 md:col-span-3 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-56 leading-relaxed">Your online bookshop for books that inspire, educate, and entertain.</p>
        </div>
        <Column title="Shop" links={[["All Books", "/?all=1"], ...categories.slice(0, 8).map((c) => [c.name, `/?category=${encodeURIComponent(c.name)}`])]} />
        <Column title="Customer Service" links={[["Track Your Order", "/orders"], ["Shopping Cart", "/cart"], ["New Arrivals", "/?sort=newest"], ["Best Value", "/?sort=price_asc"]]} />
        <Column title="Account" links={user
          ? [["My Profile", "/profile"], ["My Orders", "/orders"]]
          : [["Log In", "/login"], ["Sign Up", "/register"], ["Forgot Password", "/forgot-password"]]} />
        <ul className="col-span-2 space-y-4 border-slate-200 md:col-span-3 lg:col-span-1 lg:border-l lg:pl-10">
          {STORE_FACTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center gap-4">
              <Icon className="h-7 w-7 shrink-0" strokeWidth={1.25} aria-hidden="true" />
              <div><p className="font-semibold uppercase">{title}</p><p>{text}</p></div>
            </li>
          ))}
        </ul>
      </div>
      <div className="bg-brand text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4">
          <p>&copy; {YEAR} BookStore. All Rights Reserved.</p>
          <p className="flex items-center gap-2"><BookOpen className="h-4 w-4" aria-hidden="true" /> Pay by cash or card on delivery</p>
        </div>
      </div>
    </footer>
  );
}
