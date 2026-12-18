import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllBooks, selectAllBooks } from "../features/books/booksSlice";
import BookCover from "../components/BookCover";
import PageBanner from "../components/PageBanner";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ChevronRight, Minus, Plus } from "lucide-react";
import PostCard from "../components/PostCard";
import Photo from "../components/Photo";
import { findPost, postDate, POSTS } from "../features/blog/posts";
import NotFound from "./NotFound";
import { FREE_SHIPPING_FROM, SHIPPING_METHODS } from "../features/orders/pricing";
import { money } from "../utils/format";

// The simple pages under "Pages ▾" in the header.

// Every publisher as a square picture tile (cover of its newest book) labelled "Name [count]";
// each opens the book list for that publisher. Full width, under the page banner.
export function Brands() {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector(selectAllBooks);
  useEffect(() => {
    if (status === "idle") dispatch(fetchAllBooks());
  }, [status, dispatch]);

  const brands = useMemo(() => {
    const map = {};
    items.forEach((b) => {
      if (!b.publisher) return;
      map[b.publisher] ||= { name: b.publisher, count: 0, cover: b }; // books arrive newest first
      map[b.publisher].count += 1;
    });
    return Object.values(map).sort((x, y) => x.name.localeCompare(y.name));
  }, [items]);

  return (
    <div>
      <PageBanner title="All collections" />
      <div className="mx-auto max-w-5xl px-4 py-14">
        {(status === "idle" || status === "loading") && <p className="text-center text-slate-500">Loading...</p>}
        {status === "failed" && <p className="text-center text-red-600">{error || "Could not load brands. Please try again."}</p>}
        {status === "succeeded" && brands.length === 0 && <p className="text-center text-slate-500">No brands yet.</p>}
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {brands.map((p) => (
            <li key={p.name}>
              <Link to={`/?publisher=${encodeURIComponent(p.name)}`} className="group block text-center">
                <div className="aspect-square overflow-hidden bg-cream">
                  <div className="h-full transition duration-300 group-hover:scale-105">
                    <BookCover book={p.cover} className="h-full! rounded-none! shadow-none!" />
                  </div>
                </div>
                <p className="mt-3 font-serif text-sm font-bold group-hover:text-brand">{p.name} <span className="font-normal text-slate-500">[{p.count}]</span></p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const POSTS_PER_PAGE = 6;

// "News": banner, posts two per row, then square page buttons (?page=2 in the address).
export function Blog() {
  const [params, setParams] = useSearchParams();
  const pages = Math.max(1, Math.ceil(POSTS.length / POSTS_PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(params.get("page")) || 1));
  const shown = POSTS.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
  const go = (n) => {
    setParams(n > 1 ? { page: String(n) } : {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const btn = "flex h-9 w-9 items-center justify-center text-sm";

  return (
    <div>
      <PageBanner title="News" />
      <div className="mx-auto max-w-5xl px-4 py-16">
        {POSTS.length === 0 ? (
          <p className="border border-dashed border-slate-300 p-10 text-center text-slate-500">No posts yet. Check back soon.</p>
        ) : (
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2">
            {shown.map((p) => <PostCard key={p.slug} post={p} />)}
          </div>
        )}
        {pages > 1 && (
          <nav aria-label="News pages" className="mt-14 flex justify-center gap-2">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button key={n} onClick={() => go(n)} aria-current={n === page ? "page" : undefined}
                className={`${btn} ${n === page ? "bg-brand text-white" : "bg-ink text-white hover:bg-brand"}`}>{n}</button>
            ))}
            {page < pages && (
              <button onClick={() => go(page + 1)} aria-label="Next page" className={`${btn} bg-ink text-white hover:bg-brand`}>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

export function BlogPost() {
  const post = findPost(useParams().slug);
  if (!post) return <NotFound />;
  return (
    <article className="mx-auto max-w-3xl">
      <Link to="/blog" className="text-sm font-semibold text-slate-500 hover:text-brand">&larr; All posts</Link>
      <h1 className="mt-4 font-serif text-4xl font-bold leading-tight text-forest">{post.title}</h1>
      <p className="mt-3 text-sm text-slate-500">{post.author} · {postDate(post.date)}</p>
      <Photo src={`/images/blog/${post.slug}.jpg`} alt="" className="mt-8 aspect-16/9 w-full object-cover" />
      <div className="mt-8 space-y-5 leading-relaxed text-slate-700">
        {post.body.map((para, i) => <p key={i}>{para}</p>)}
      </div>
    </article>
  );
}

const { standard, express } = SHIPPING_METHODS;
// Answers describe how the shop really works (delivery prices come from the checkout settings). Keep them true.
const FAQS = [
  { q: "How will my order be delivered to me?",
    a: `By courier to the address you enter at checkout. Standard delivery takes ${standard.days[0]}–${standard.days[1]} days and express takes ${express.days[0]}–${express.days[1]} days.` },
  { q: "What do I need to know?",
    a: "You need a free account to place an order. All prices are in Indian rupees (₹). You can pay by card online, or in cash or by card to the courier when your books arrive." },
  { q: "How will I know if my order is placed successfully?",
    a: "After you place your order you'll see a confirmation page with your order number, and the order appears in My Orders straight away." },
  { q: "How do I check the status of my order?",
    a: "Log in and open My Orders. Each order shows its status: Placed, Shipped, Delivered or Cancelled. Open an order to see its full details." },
  { q: "Can I cancel my order?",
    a: "Yes, until it has been shipped. Open the order in My Orders and choose Cancel order. If you paid by card online, the payment is refunded to your card." },
  { q: "Do you allow exchanges?",
    a: "Books can be returned within 30 days. To get a different book, return the one you have and place a new order for the one you want." },
  { q: "What are the shipping charges?",
    a: `Standard delivery is free on orders from ${money(FREE_SHIPPING_FROM)}; below that it costs ${money(standard.cost(0))}. Express delivery costs ${money(express.cost())}.` },
];

// One question bar; click to open its answer.
function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center gap-6 bg-brand px-5 py-5 text-left font-serif font-bold text-white hover:bg-brand-dark">
        {open ? <Minus className="h-5 w-5 shrink-0" strokeWidth={3} aria-hidden="true" /> : <Plus className="h-5 w-5 shrink-0" strokeWidth={3} aria-hidden="true" />}
        {q}
      </button>
      {open && <p className="fade-in border border-t-0 border-slate-200 px-5 py-5 pl-16 text-sm leading-relaxed text-slate-600">{a}</p>}
    </div>
  );
}

export function Faq() {
  return (
    <div>
      <PageBanner title="FAQ's" />
      <div className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="text-center font-serif text-3xl font-bold">FAQ</h2>
        <span className="mx-auto mt-3 block h-0.5 w-16 bg-brand" aria-hidden="true" />
        <div className="mt-12 space-y-4">
          {FAQS.map((f) => <FaqItem key={f.q} {...f} />)}
        </div>
      </div>
    </div>
  );
}
