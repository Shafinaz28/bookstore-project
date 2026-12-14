import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, CreditCard, Truck } from "lucide-react";
import BookCard from "../components/BookCard";
import BookCover, { coverColor } from "../components/BookCover";
import { FREE_SHIPPING_FROM } from "../features/orders/pricing";
import { money } from "../utils/format";

const Container = ({ className = "", children }) => <div className={`mx-auto max-w-7xl px-4 ${className}`}>{children}</div>;

const ArrowButton = ({ dir, onClick, className = "", label }) => {
  const Icon = dir === "left" ? ChevronLeft : ChevronRight;
  return (
    <button onClick={onClick} aria-label={label}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white shadow transition hover:bg-brand ${className}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
};

const ViewAll = ({ to }) => (
  <Link to={to} className="flex shrink-0 items-center gap-1 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark">
    View All <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
  </Link>
);

// "Title ———————— [right side]"
function SectionHead({ title, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-4">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <span className="hidden h-px flex-1 bg-slate-200 sm:block" />
      {children}
    </div>
  );
}

// Horizontal row scrolled by the arrow buttons on either side.
function Carousel({ children, label }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar flex snap-x gap-5 overflow-x-auto scroll-smooth pb-2">{children}</div>
      <ArrowButton dir="left" label={`Previous ${label}`} onClick={() => scroll(-1)} className="absolute -left-4 top-1/3 hidden md:flex" />
      <ArrowButton dir="right" label={`Next ${label}`} onClick={() => scroll(1)} className="absolute -right-4 top-1/3 hidden md:flex" />
    </div>
  );
}

const slideItem = "w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc(25%-15px)]";

function Hero({ slides }) {
  const [i, setI] = useState(0);
  const slide = slides[i];
  const go = (d) => setI((n) => (n + d + slides.length) % slides.length);

  return (
    <section className="bg-blush">
      <Container className="relative grid items-center gap-8 py-14 md:grid-cols-2 md:py-20">
        <div key={i} className="fade-in text-center md:pl-16 md:text-left">
          <p className="mb-3 font-medium text-brand">{slide.kicker}</p>
          <h1 className="text-4xl font-medium leading-tight md:text-5xl">{slide.title}</h1>
          <Link to={slide.to} className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold shadow-sm hover:text-brand">
            Shop Now <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div key={`c${i}`} className="fade-in relative mx-auto hidden h-80 w-[26rem] md:block">
          {slide.books.slice(0, 4).map((b, n) => (
            <Link key={b.id} to={`/books/${b.id}`} className="absolute top-0 w-40 transition hover:z-10 hover:-translate-y-2"
              style={{ left: n * 80, top: n % 2 ? 24 : 0, zIndex: n === 1 ? 5 : n }}>
              <BookCover book={b} className="shadow-2xl" />
            </Link>
          ))}
        </div>
        {slides.length > 1 && (
          <>
            <ArrowButton dir="left" label="Previous slide" onClick={() => go(-1)} className="absolute left-4 top-1/2 -translate-y-1/2" />
            <ArrowButton dir="right" label="Next slide" onClick={() => go(1)} className="absolute right-4 top-1/2 -translate-y-1/2" />
            <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
              {slides.map((_, n) => (
                <button key={n} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} aria-current={n === i}
                  className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-brand" : "w-2 bg-ink/20"}`} />
              ))}
            </div>
          </>
        )}
      </Container>
    </section>
  );
}

function Features({ count }) {
  const items = [
    { icon: CreditCard, title: "Easy Payment", text: "Card online, or cash or card on delivery" },
    { icon: Truck, title: "Free Delivery", text: `Standard delivery free from ${money(FREE_SHIPPING_FROM)}` },
    { icon: BookOpen, title: "Availability", text: `${count} ${count === 1 ? "book" : "books"} on our shelves` },
  ];
  return (
    <Container className="grid gap-4 py-10 md:grid-cols-3">
      {items.map(({ icon: Icon, title, text }) => (
        <div key={title} className="flex items-center gap-4 rounded-md bg-cream px-6 py-5">
          <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">{title}</p>
            <p className="text-xs text-slate-500">{text}</p>
          </div>
        </div>
      ))}
    </Container>
  );
}

function PopularBooks({ tabs }) {
  const available = tabs.filter((t) => t.books.length > 0);
  const [active, setActive] = useState(0);
  const tab = available[active] || available[0];
  if (!tab) return null;
  return (
    <Container className="py-8">
      <SectionHead title="Popular Books">
        <div className="flex gap-1 rounded-md bg-cream p-1" role="tablist">
          {available.map((t, n) => (
            <button key={t.label} role="tab" aria-selected={n === active} onClick={() => setActive(n)}
              className={`rounded px-4 py-1.5 text-xs font-semibold transition ${n === active ? "bg-brand text-white" : "text-slate-600 hover:text-brand"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </SectionHead>
      <div key={tab.label} className="fade-in grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
        {tab.books.map((b) => <BookCard key={b.id} book={b} />)}
      </div>
    </Container>
  );
}

function PromoBanner({ tone, kicker, title, to, books }) {
  const orange = tone === "orange";
  return (
    <div className={`relative flex min-h-48 items-center overflow-hidden px-8 py-8 md:px-12 ${orange ? "bg-brand text-white" : "bg-sun text-ink"}`}>
      <div className="relative z-10">
        <p className="text-sm">{kicker}</p>
        <p className="mt-1 text-3xl font-bold">{title}</p>
        <Link to={to} className="mt-4 inline-block text-sm font-semibold underline underline-offset-4 hover:opacity-80">Shop Now</Link>
      </div>
      <div className="absolute -right-2 bottom-4 hidden w-56 sm:block">
        {books.slice(0, 2).map((b, n) => (
          <div key={b.id} className="absolute bottom-0 w-28" style={{ right: n * 70 + 10, transform: `rotate(${n ? -8 : 6}deg)` }}>
            <BookCover book={b} className="shadow-2xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Authors({ authors }) {
  if (authors.length === 0) return null;
  return (
    <Container className="py-8">
      <SectionHead title="Favorite Authors"><ViewAll to="/?all=1&sort=title" /></SectionHead>
      <Carousel label="authors">
        {authors.map(({ name, count }) => (
          <Link key={name} to={`/?search=${encodeURIComponent(name)}`} className={`${slideItem} group text-center`}>
            <div className="flex aspect-square items-center justify-center rounded-md text-5xl font-semibold text-white transition group-hover:opacity-90"
              style={{ background: coverColor(name) }}>
              {name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}
            </div>
            <p className="mt-3 text-sm font-semibold group-hover:text-brand">{name}</p>
            <p className="text-xs text-slate-500">{count} published {count === 1 ? "book" : "books"}</p>
          </Link>
        ))}
      </Carousel>
    </Container>
  );
}

function Categories({ categories }) {
  if (categories.length === 0) return null;
  return (
    <Container className="py-8">
      <SectionHead title="Shop by Category"><ViewAll to="/?all=1" /></SectionHead>
      <Carousel label="categories">
        {categories.map(({ name, books }) => (
          <Link key={name} to={`/?category=${encodeURIComponent(name)}`} className={`${slideItem} group`}>
            <div className="flex aspect-[4/3] items-end justify-center gap-2 overflow-hidden rounded-md px-6 pt-6"
              style={{ background: `${coverColor(name)}1a` }}>
              {books.slice(0, 3).map((b, n) => (
                <div key={b.id} className={`w-1/3 transition group-hover:-translate-y-1 ${n === 1 ? "translate-y-2" : "translate-y-5"}`}>
                  <BookCover book={b} className="shadow-lg" />
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">{books.length} {books.length === 1 ? "book" : "books"}</p>
            <p className="font-semibold group-hover:text-brand">{name}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white">
              Browse <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </Carousel>
    </Container>
  );
}

export default function HomeLanding({ books }) {
  const data = useMemo(() => {
    const inStock = books.filter((b) => b.stock > 0);
    const cheapest = [...inStock].sort((a, b) => Number(a.price) - Number(b.price));

    const byCategory = {};
    const byAuthor = {};
    books.forEach((b) => {
      if (b.category) (byCategory[b.category] ||= []).push(b);
      if (b.author) byAuthor[b.author] = (byAuthor[b.author] || 0) + 1;
    });
    const categories = Object.entries(byCategory).map(([name, list]) => ({ name, books: list }))
      .sort((a, b) => b.books.length - a.books.length);
    const authors = Object.entries(byAuthor).map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 10);

    const lowest = cheapest[0] ? Number(cheapest[0].price) : null;
    const slides = [
      { kicker: "Fresh on the shelves", title: "New Arrivals Every Week", to: "/?all=1", books: books.slice(0, 4) },
      lowest != null && { kicker: "Great reads, small prices", title: `Books Starting At ${money(lowest)}`, to: "/?all=1&sort=price_asc&stock=1", books: cheapest.slice(0, 4) },
      ...categories.slice(0, 2).map((c) => ({
        kicker: `${c.books.length} ${c.books.length === 1 ? "title" : "titles"} to explore`,
        title: `Discover ${c.name}`, to: `/?category=${encodeURIComponent(c.name)}`, books: c.books.slice(0, 4),
      })),
    ].filter((s) => s && s.books.length > 0);

    return { inStock, cheapest, categories, authors, slides, lowest };
  }, [books]);

  const { inStock, cheapest, categories, authors, slides, lowest } = data;
  const almostGone = inStock.filter((b) => b.stock <= 5);
  const pick = categories[0];

  return (
    <div>
      {slides.length > 0 && <Hero slides={slides} />}
      <Features count={books.length} />

      <PopularBooks tabs={[
        { label: "New Arrivals", books: books.slice(0, 8) },
        { label: "Best Value", books: cheapest.slice(0, 8) },
        { label: "Almost Gone", books: almostGone.slice(0, 8) },
      ]} />

      {lowest != null && (
        <Container className="grid gap-0 py-8 md:grid-cols-2">
          <PromoBanner tone="orange" kicker={`Prices from ${money(lowest)}`} title="Best Value"
            to="/?all=1&sort=price_asc&stock=1" books={cheapest} />
          {pick && (
            <PromoBanner tone="yellow" kicker="Our top shelf" title={pick.name}
              to={`/?category=${encodeURIComponent(pick.name)}`} books={pick.books} />
          )}
        </Container>
      )}

      {books.length > 8 && (
        <Container className="py-8">
          <SectionHead title="More to Explore"><ViewAll to="/?all=1" /></SectionHead>
          <Carousel label="books">
            {books.slice(8, 24).map((b) => <div key={b.id} className={slideItem}><BookCard book={b} /></div>)}
          </Carousel>
        </Container>
      )}

      <Authors authors={authors} />
      <Categories categories={categories} />
    </div>
  );
}
