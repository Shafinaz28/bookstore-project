import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Baby, BookOpen, Briefcase, Code, GraduationCap, Headphones, Landmark, Mountain, Rocket, Sprout, TreeDeciduous,
} from "lucide-react";
import BookCover from "../components/BookCover";
import BookTile from "../components/BookTile";
import FeaturedAuthor from "../components/FeaturedAuthor";
import PostCard from "../components/PostCard";
import { POSTS } from "../features/blog/posts";
import Photo from "../components/Photo";
import { STORE_FACTS } from "../components/storeFacts";
import { categorySlug, discountPercent, money } from "../utils/format";

const Container = ({ className = "", children }) => <div className={`mx-auto max-w-7xl px-4 ${className}`}>{children}</div>;


// Book covers leaning together: stands in for a photo that hasn't been added yet.
function CoverFan({ books, className = "" }) {
  return (
    <div className={`flex items-center justify-center ${className}`} aria-hidden="true">
      {books.slice(0, 3).map((b, n) => (
        <div key={b.id} className="-mx-3 w-1/3 max-w-44" style={{ transform: `rotate(${(n - 1) * 5}deg)`, zIndex: n === 1 ? 1 : 0 }}>
          <BookCover book={b} className="shadow-xl" />
        </div>
      ))}
    </div>
  );
}

// One banner: change the wording here.
const HERO = {
  kicker: "Discover your next favourite book",
  title: "Stories That Stay With You Long After the Last Page",
  text: "From gripping fiction to practical guides, find books for every reader. Order in a few clicks and get them delivered to your door.",
  to: "/?all=1",
};

function Hero({ books }) {
  return (
    <section className="relative overflow-hidden bg-cream">
      <Photo src="/images/hero.jpg" className="absolute inset-0 h-full w-full object-cover object-right"
        fallback={<CoverFan books={books} className="absolute inset-y-0 right-0 hidden w-1/2 px-12 md:flex" />} />
      {/* Keeps the text readable on top of the photo */}
      <div className="absolute inset-0 bg-white/80 md:bg-transparent md:bg-linear-to-r md:from-white/90 md:via-white/60 md:via-45% md:to-transparent md:to-70%" />
      <Container className="relative flex min-h-[24rem] items-center py-12 md:min-h-[30rem]">
        <div className="max-w-xl">
          <p className="text-2xl md:text-3xl">{HERO.kicker}</p>
          <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.15] text-brand md:text-5xl">{HERO.title}</h1>
          <p className="mt-5 max-w-lg text-sm leading-relaxed">{HERO.text}</p>
          <Link to={HERO.to} className="mt-6 inline-block bg-brand px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-dark">Shop Now</Link>
        </div>
      </Container>
    </section>
  );
}

function Facts() {
  return (
    <div className="border-b border-slate-200">
      <Container className="py-6">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
          {STORE_FACTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-4">
              <Icon className="h-7 w-7 shrink-0" strokeWidth={1.25} aria-hidden="true" />
              <div>
                <p className="font-serif text-sm font-bold uppercase tracking-wide">{title}</p>
                <p className="mt-1 text-xs text-slate-500">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}

// Picture file name for a category: "Business & Money" → "business-money".
const slug = categorySlug;

// Always shown on the home page, in this order; any other category that has books follows.
// The 6 categories shown under "Shop by Category" (each has a photo in public/images/categories).
const MAIN_CATEGORIES = ["Fiction", "Non-Fiction", "Self-Help", "Business & Money", "Children's Books", "Biographies"];

// Icon and circle colour for categories without a picture; the first matching word wins.
const CATEGORY_LOOKS = [
  [/non.?fiction|travel/i, Mountain, "#dbe4ec"],
  [/science fiction|sci.?fi|space/i, Rocket, "#dfe0f0"],
  [/fiction|classic|novel/i, TreeDeciduous, "#f3edd9"],
  [/self|habit|health/i, Sprout, "#f1ece0"],
  [/business|money|finance/i, Briefcase, "#efe3d8"],
  [/child|kid/i, Baby, "#fbdcd3"],
  [/young|teen/i, Headphones, "#efe3d8"],
  [/bio|academic|education/i, GraduationCap, "#efe3d8"],
  [/program|tech|computer/i, Code, "#dde9e3"],
  [/history|politic/i, Landmark, "#efe3d8"],
];

function Categories({ categories }) {
  return (
    <Container className="py-12">
      <h2 className="mb-8 text-center text-2xl font-medium uppercase">Shop by Category</h2>
      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-8 xl:gap-x-14">
        {categories.map((name) => {
          const [, Icon, color] = CATEGORY_LOOKS.find(([words]) => words.test(name)) || [null, BookOpen, "#f1ece0"];
          return (
            <li key={name}>
              <Link to={`/?category=${encodeURIComponent(name)}`} className="group block w-32 text-center">
                <span className="mx-auto flex h-30 w-30 items-center justify-center overflow-hidden rounded-full transition group-hover:scale-105" style={{ background: color }}>
                  <Photo src={`/images/categories/${slug(name)}.jpg`} className="h-full w-full object-cover"
                    fallback={<Icon className="h-14 w-14 text-brand" strokeWidth={1.25} aria-hidden="true" />} />
                </span>
                <span className="mt-4 block font-semibold sm:-mx-4 sm:whitespace-nowrap">{name}</span>
                <span className="mt-1 block text-sm underline-offset-4 group-hover:underline">Shop Now</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Container>
  );
}

// Centred "NEW ARRIVALS" title, category tabs, then a grid of the 8 newest books in that tab.
function NewArrivals({ books }) {
  const [tab, setTab] = useState("");
  // The four categories with the most books become tabs.
  const tabs = useMemo(() => {
    const counts = {};
    books.forEach((b) => b.category && (counts[b.category] = (counts[b.category] || 0) + 1));
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b)).slice(0, 4);
  }, [books]);
  const shown = books.filter((b) => !tab || b.category === tab).slice(0, 8);
  if (books.length === 0) return null;

  const pill = (active) => `px-3 py-1.5 text-xs font-medium shadow-md transition ${active ? "bg-brand text-white" : "bg-white text-ink hover:text-brand"}`;
  return (
    <Container className="py-12">
      <h2 className="text-center font-serif text-xl font-bold uppercase tracking-wide">New Arrivals</h2>
      <span className="mx-auto mt-3 block h-px w-12 bg-ink" aria-hidden="true" />
      {tabs.length > 1 && (
        <div className="mt-6 flex flex-wrap justify-center gap-3" role="tablist" aria-label="New arrivals by category">
          <button role="tab" aria-selected={!tab} onClick={() => setTab("")} className={pill(!tab)}>All</button>
          {tabs.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={pill(tab === t)}>{t}</button>
          ))}
        </div>
      )}
      <ul key={tab} className="fade-in mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
        {shown.map((b) => <li key={b.id}><BookTile book={b} /></li>)}
      </ul>
      <div className="mt-10 text-center">
        <Link to={tab ? `/?category=${encodeURIComponent(tab)}` : NEWEST} className="inline-flex items-center gap-2 text-sm font-medium uppercase underline-offset-4 hover:underline">
          View All <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>
    </Container>
  );
}

// Full-width centred banner. The offer line uses real prices: the biggest discount set by MRP, else the lowest price.
function Festival({ books }) {
  const inStock = books.filter((b) => b.stock > 0);
  if (inStock.length === 0) return null;
  const maxOff = Math.max(0, ...inStock.map(discountPercent));
  const lowest = Math.min(...inStock.map((b) => Number(b.price)));
  return (
    <Container className="py-8">
      <section className="relative flex min-h-48 items-center justify-center overflow-hidden bg-cream px-6 py-12 text-center">
        <Photo src="/images/festival.jpg" className="absolute inset-y-0 right-0 hidden h-full w-1/4 object-cover md:block" />
        <div className="relative">
          <p className="text-lg">Shop a wide range of collections</p>
          <h2 className="mt-2 font-serif text-4xl font-bold uppercase tracking-wide text-brand">Book Festival</h2>
          <p className="mt-3 text-xs uppercase tracking-wide text-slate-600">
            {maxOff > 0 ? <>Up to <b className="text-ink">{maxOff}% off</b> on selected books</> : <>Books from <b className="text-ink">{money(lowest)}</b></>}
          </p>
          <Link to={maxOff > 0 ? "/?all=1&stock=1" : BEST_VALUE} className="mt-5 inline-block bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-dark">Shop Now</Link>
        </div>
      </section>
    </Container>
  );
}

// Picture on the left, offer on the right. Picks the category holding the biggest real discount (MRP above price);
// with no discounts it shows the lowest price instead.
function SpecialOffer({ books }) {
  const inStock = books.filter((b) => b.stock > 0);
  if (inStock.length === 0) return null;
  const best = inStock.reduce((top, b) => (b.category && discountPercent(b) > discountPercent(top || {}) ? b : top), null);
  const off = best ? discountPercent(best) : 0;
  const cheapestBook = inStock.reduce((a, b) => (Number(b.price) < Number(a.price) ? b : a));
  const offer = off > 0
    ? { line1: `Up to ${off}% Off On`, line2: `${best.category} Books`, to: `/?category=${encodeURIComponent(best.category)}`,
        text: `Selected ${best.category.toLowerCase()} titles are now below their original price. Grab yours while stocks last.` }
    : { line1: "Great Reads From", line2: money(cheapestBook.price), to: BEST_VALUE,
        text: "Find quality books at prices that are easy on your pocket, sorted with the lowest prices first." };

  // Two covers from the offer: a big one tilted off the left edge, a small one peeking in at the bottom right.
  const pool = best ? inStock.filter((b) => b.category === best.category) : [cheapestBook];
  const [bigCover, smallCover = inStock.find((b) => b.id !== bigCover?.id)] = pool;

  return (
    <section className="relative overflow-hidden bg-slate-100"
      style={{ backgroundImage: "repeating-conic-gradient(rgb(0 0 0 / 0.025) 0 25%, transparent 0 50%)", backgroundSize: "56px 56px" }}>
      <Link to={offer.to} tabIndex={-1} aria-hidden="true"
        className="absolute -left-20 -top-16 hidden w-80 rotate-[28deg] shadow-2xl transition hover:rotate-[24deg] md:block lg:-left-10 lg:w-96">
        <BookCover book={bigCover} className="rounded-none! shadow-none!" />
      </Link>
      {smallCover && (
        <Link to={`/books/${smallCover.id}`} tabIndex={-1} aria-hidden="true"
          className="absolute -bottom-24 right-6 hidden w-36 -rotate-12 shadow-xl transition hover:-translate-y-2 lg:block">
          <BookCover book={smallCover} className="rounded-none! shadow-none!" />
        </Link>
      )}
      <Container className="relative flex min-h-80 items-center py-14 md:justify-end">
        <div className="max-w-md md:w-1/2 md:max-w-none md:pl-10">
          <p className="text-lg text-slate-600">Special Offers</p>
          <h2 className="mt-2 font-serif text-3xl font-bold leading-snug text-brand">{offer.line1}<br />{offer.line2}</h2>
          <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-500">{offer.text}</p>
          <Link to={offer.to} className="mt-5 inline-block bg-ink px-5 py-2 text-xs font-semibold text-white hover:bg-black">Shop Now</Link>
        </div>
      </Container>
    </section>
  );
}

// Four in-stock books on offer, changing each day. Discounted books (MRP above price) come first,
// then the lowest-priced ones; the day of the year picks where in that list today's four start.
function DailyDeals({ books }) {
  const deals = useMemo(() => {
    const inStock = books.filter((b) => b.stock > 0);
    const discounted = inStock.filter((b) => discountPercent(b) > 0).sort((a, b) => discountPercent(b) - discountPercent(a));
    const cheap = inStock.filter((b) => !discountPercent(b)).sort((a, b) => Number(a.price) - Number(b.price));
    const list = [...discounted, ...cheap].slice(0, 12);
    if (list.length <= 4) return list;
    const now = new Date();
    const day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const start = (day * 4) % list.length;
    return [...list.slice(start), ...list.slice(0, start)].slice(0, 4);
  }, [books]);
  if (deals.length === 0) return null;

  return (
    <Container className="py-12">
      <h2 className="text-center font-serif text-xl font-bold uppercase tracking-wide">Daily Deals</h2>
      <span className="mx-auto mt-3 block h-px w-12 bg-ink" aria-hidden="true" />
      <ul className="mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
        {deals.map((b) => <li key={b.id}><BookTile book={b} /></li>)}
      </ul>
    </Container>
  );
}

// Wide banner with a soft background picture (public/images/gifts.jpg) and centred text.
// Until that picture exists, faded book covers lie across the bottom instead.
function Gifts({ books }) {
  return (
    <section className="relative mt-8 overflow-hidden bg-cream">
      <Photo src="/images/gifts.jpg" className="absolute inset-0 h-full w-full object-cover"
        fallback={
          <div className="absolute inset-x-0 -bottom-24 flex justify-center gap-6 opacity-25 blur-[1px]" aria-hidden="true">
            {books.slice(0, 8).map((b, n) => (
              <div key={b.id} className="w-32 shrink-0" style={{ transform: `rotate(${n % 2 ? 8 : -6}deg)` }}><BookCover book={b} /></div>
            ))}
          </div>
        } />
      <div className="absolute inset-0 bg-white/40" />
      <div className="relative flex min-h-56 flex-col items-center justify-center px-4 py-12 text-center md:min-h-64 md:pr-[15%]">
        <h2 className="font-serif text-4xl font-bold text-brand">Wonderful Gifts</h2>
        <p className="mt-2 text-sm text-slate-600">Give your family and friends a book</p>
        <Link to="/?all=1" className="mt-5 inline-block bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-dark">Shop Now</Link>
      </div>
    </section>
  );
}

// The three newest blog posts.
function LatestNews() {
  if (POSTS.length === 0) return null;
  return (
    <Container className="py-12">
      <h2 className="text-center font-serif text-xl font-bold uppercase tracking-wide">Latest News</h2>
      <span className="mx-auto mt-3 block h-px w-12 bg-ink" aria-hidden="true" />
      <div className="mx-auto mt-10 grid max-w-5xl gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {POSTS.slice(0, 3).map((p) => <PostCard key={p.slug} post={p} />)}
      </div>
      <div className="mt-10 text-center">
        <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-medium uppercase underline-offset-4 hover:underline">
          All Posts <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>
    </Container>
  );
}

// Publisher names set like logos, six at a time; each opens that publisher's books.
const LOGO_STYLES = ["font-serif font-bold tracking-wide", "font-sans font-light tracking-[0.3em]", "font-serif italic",
  "font-sans font-bold tracking-widest", "font-serif tracking-[0.2em]", "font-sans font-medium tracking-wider"];
function PublisherStrip({ books }) {
  const [page, setPage] = useState(0);
  const names = useMemo(() => [...new Set(books.map((b) => b.publisher).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [books]);
  if (names.length === 0) return null;
  const pages = Math.ceil(names.length / 6);
  const current = Math.min(page, pages - 1);

  return (
    <div className="border-t border-slate-200 bg-slate-50">
      <Container className="py-10">
        <ul key={current} className="fade-in grid grid-cols-2 items-center gap-8 sm:grid-cols-3 lg:grid-cols-6">
          {names.slice(current * 6, current * 6 + 6).map((name, n) => (
            <li key={name} className="text-center">
              <Link to={`/?publisher=${encodeURIComponent(name)}`} title={`Books from ${name}`}
                className={`block text-lg uppercase leading-tight text-slate-400 transition hover:text-brand ${LOGO_STYLES[n % LOGO_STYLES.length]}`}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
        {pages > 1 && (
          <div className="mt-8 flex justify-center gap-1.5">
            {Array.from({ length: pages }, (_, n) => (
              <button key={n} onClick={() => setPage(n)} aria-label={`Publishers page ${n + 1}`} aria-current={n === current}
                className={`h-2 rounded-full transition-all ${n === current ? "w-5 bg-brand" : "w-2 bg-slate-300"}`} />
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}

const BEST_VALUE = "/?all=1&sort=price_asc&stock=1";
const NEWEST = "/?sort=newest";

export default function HomeLanding({ books }) {
  return (
    <div>
      <Hero books={books} />
      <Facts />
      <Categories categories={MAIN_CATEGORIES} />
      <NewArrivals books={books} />
      <Festival books={books} />
      <FeaturedAuthor books={books} />
      <SpecialOffer books={books} />
      <DailyDeals books={books} />
      <Gifts books={books} />
      <LatestNews />
      <PublisherStrip books={books} />
    </div>
  );
}
