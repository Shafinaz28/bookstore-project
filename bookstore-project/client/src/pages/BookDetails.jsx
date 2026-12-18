import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Heart, Minus, Plus, Share2, Truck } from "lucide-react";
import { fetchBookById, fetchRelatedBooks, selectCurrentBook, selectRelatedBooks } from "../features/books/booksSlice";
import { selectUser } from "../features/auth/authSlice";
import { addToCart, openCart } from "../features/cart/cartSlice";
import { WISHLIST, useSavedList } from "../features/lists/savedLists";
import { FREE_SHIPPING_FROM, SHIPPING_METHODS } from "../features/orders/pricing";
import api from "../api/axios";
import BookCover from "../components/BookCover";
import BookTile from "../components/BookTile";
import PageBanner from "../components/PageBanner";
import { discountPercent, money } from "../utils/format";

// Keyed on the id so quantity and messages reset when moving to another book.
export default function BookDetails() {
  const { id } = useParams();
  return <BookDetailsView key={id} id={id} />;
}

const categoryUrl = (c) => `/?category=${encodeURIComponent(c)}`;

// Left column: the top-selling books as small rows (this book left out).
function BestSales({ currentId }) {
  const [books, setBooks] = useState([]);
  useEffect(() => {
    let alive = true;
    api.get("/books", { params: { sort: "best_selling", inStock: true, limit: 4 } })
      .then((res) => alive && setBooks(res.data.books))
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const list = books.filter((b) => b.id !== currentId).slice(0, 3);
  if (list.length === 0) return null;
  return (
    <aside>
      <h2 className="font-serif text-lg font-bold">Best Sales</h2>
      <ul className="mt-4 space-y-4">
        {list.map((b) => (
          <li key={b.id}>
            <Link to={`/books/${b.id}`} className="group flex items-center gap-3">
              <span className="w-14 shrink-0"><BookCover book={b} className="aspect-2/3! rounded-none! shadow-none!" /></span>
              <span>
                <span className="line-clamp-2 font-serif text-sm font-bold group-hover:text-brand">{b.title}</span>
                <span className="mt-1 block text-xs text-slate-500">{money(b.price)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

// "Label   value" row in the details list.
function Row({ label, children }) {
  if (children == null || children === "") return null;
  return (
    <div className="flex items-center gap-4 text-sm">
      <dt className="w-28 shrink-0 font-semibold">{label}</dt>
      <dd className="text-slate-600">{children}</dd>
    </div>
  );
}
const chip = "inline-block bg-ink px-3 py-1 text-xs font-semibold text-white";

function Tabs({ book }) {
  const [tab, setTab] = useState("description");
  const { standard, express } = SHIPPING_METHODS;
  const facts = [
    ["Author", book.author],
    ["Publisher", book.publisher],
    ["Category", book.category && <Link to={categoryUrl(book.category)} className="text-brand hover:underline">{book.category}</Link>],
    ["Language", book.language],
    ["Pages", book.pages],
    ["First published", book.published_year],
  ].filter(([, v]) => v);
  const tabBtn = (active) => `px-5 py-2.5 text-sm font-semibold text-white ${active ? "bg-brand" : "bg-ink hover:bg-brand-dark"}`;

  return (
    <section className="mt-16">
      <div role="tablist" className="flex flex-wrap gap-2">
        <button role="tab" aria-selected={tab === "description"} onClick={() => setTab("description")} className={tabBtn(tab === "description")}>Description</button>
        <button role="tab" aria-selected={tab === "shipping"} onClick={() => setTab("shipping")} className={tabBtn(tab === "shipping")}>Shipping Information</button>
      </div>
      <div role="tabpanel" className="border border-slate-200 p-6 text-sm leading-relaxed text-slate-600">
        {tab === "description" ? (
          <>
            {book.description && (
              <>
                <h3 className="font-semibold text-ink">Description</h3>
                <p className="mt-2">{book.description}</p>
              </>
            )}
            {facts.length > 0 && (
              <ul className="mt-5 list-disc space-y-1 pl-5 marker:text-brand">
                {facts.map(([label, value]) => <li key={label}><b className="text-ink">{label}:</b> {value}</li>)}
              </ul>
            )}
            <h3 className="mt-5 font-semibold text-ink">Terms of sale</h3>
            <p className="mt-2">Books can be returned within 30 days of delivery, hassle free.</p>
          </>
        ) : (
          <ul className="list-disc space-y-2 pl-5 marker:text-brand">
            <li><b className="text-ink">{standard.label}:</b> {standard.days[0]}–{standard.days[1]} days. Free on orders from {money(FREE_SHIPPING_FROM)}, otherwise {money(standard.cost(0))}.</li>
            <li><b className="text-ink">{express.label}:</b> {express.days[0]}–{express.days[1]} days for {money(express.cost())}.</li>
            <li>Pay by card online, or in cash or by card to the courier on delivery.</li>
            <li>Track every order in My Orders. You can cancel an order until it has been shipped.</li>
          </ul>
        )}
      </div>
    </section>
  );
}

function RelatedBooks({ book }) {
  const dispatch = useDispatch();
  const { forId, items } = useSelector(selectRelatedBooks);

  useEffect(() => {
    const request = dispatch(fetchRelatedBooks(book));
    return () => request.abort();
  }, [book, dispatch]);

  if (forId !== book.id || items.length === 0) return null;
  return (
    <section className="mt-16">
      <h2 className="text-center font-serif text-2xl font-bold">Related Products</h2>
      <span className="mx-auto mt-3 block h-0.5 w-12 bg-brand" aria-hidden="true" />
      <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
        {items.slice(0, 4).map((b) => <li key={b.id}><BookTile book={b} /></li>)}
      </ul>
    </section>
  );
}

function BookDetailsView({ id }) {
  const user = useSelector(selectUser);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const wishlist = useSavedList(WISHLIST);
  const { book, status, error: loadError } = useSelector(selectCurrentBook);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const request = dispatch(fetchBookById(id));
    window.scrollTo(0, 0);
    return () => request.abort();
  }, [id, dispatch]);

  // Adds to the cart and slides the cart open; with goToCart it goes straight to checkout instead ("Buy it now").
  const handleAdd = async (goToCart = false) => {
    if (!user) return navigate("/login");
    setError("");
    setAdding(true);
    try {
      await dispatch(addToCart({ bookId: book.id, quantity })).unwrap();
      if (goToCart) return navigate("/checkout");
      dispatch(openCart());
    } catch (err) {
      setError(err);
    } finally {
      setAdding(false);
    }
  };

  // Phone share sheet where there is one; otherwise copy the link.
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: book.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch { /* closed the share sheet */ }
  };

  const stale = book && String(book.id) !== String(id);
  if (status === "idle" || status === "loading" || stale) return <p className="mx-auto max-w-6xl px-4 py-10 text-slate-500">Loading...</p>;
  if (!book) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="font-serif text-2xl font-bold">{loadError || "Book not found"}</p>
        <Link to="/?all=1" className="mt-4 inline-block bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Browse all books</Link>
      </div>
    );
  }

  const soldOut = book.stock <= 0;
  const lowStock = !soldOut && book.stock <= 5;
  const off = discountPercent(book);
  const saved = wishlist.has(book.id);
  const { standard, express } = SHIPPING_METHODS;
  const button = "flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white disabled:opacity-50";

  return (
    <div>
      <PageBanner title="Product" crumb={book.title} />

      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 lg:grid-cols-[180px_minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="order-3 lg:order-1"><BestSales currentId={book.id} /></div>

          {/* Cover */}
          <div className="order-1 mx-auto w-full max-w-sm lg:order-2">
            <div className="relative">
              <BookCover book={book} className="aspect-2/3! rounded-none!" />
              {off > 0 && <span className="absolute left-3 top-3 bg-red-700 px-2 py-0.5 text-xs font-bold text-white">{off}% off</span>}
            </div>
          </div>

          {/* Details */}
          <div className="order-2 lg:order-3">
            <h1 className="font-serif text-3xl font-bold leading-tight">{book.title}</h1>
            {book.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-500">{book.description}</p>}

            <p className="mt-4 flex flex-wrap items-center gap-2 text-2xl font-bold">
              {money(book.price)}
              {off > 0 && <s className="text-base font-normal text-slate-400">{money(book.mrp)}</s>}
              {off > 0 && <span className="bg-red-700 px-2 py-0.5 text-xs font-bold text-white">Save {off}%</span>}
            </p>

            <dl className="mt-5 space-y-3">
              <Row label="Author"><Link to={`/?search=${encodeURIComponent(book.author)}`} className="hover:text-brand hover:underline">{book.author}</Link></Row>
              <Row label="Publisher">{book.publisher && <Link to={`/?publisher=${encodeURIComponent(book.publisher)}`} className="hover:text-brand hover:underline">{book.publisher}</Link>}</Row>
              <Row label="Type">{book.category && <Link to={categoryUrl(book.category)} className="hover:text-brand hover:underline">{book.category}</Link>}</Row>
              <Row label="Language">{book.language && <span className={chip}>{book.language}</span>}</Row>
              <Row label="Published">{book.published_year && <span className={chip}>{book.published_year}</span>}</Row>
              <Row label="Pages">{book.pages}</Row>
              {!soldOut && (
                <Row label="Quantity">
                  <span className="inline-flex items-center border border-slate-300">
                    <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Decrease quantity"
                      className="flex h-8 w-8 items-center justify-center hover:bg-slate-100 disabled:opacity-30"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-9 text-center text-sm font-semibold text-ink" aria-live="polite">{quantity}</span>
                    <button onClick={() => setQuantity((q) => Math.min(book.stock, q + 1))} disabled={quantity >= book.stock} aria-label="Increase quantity"
                      className="flex h-8 w-8 items-center justify-center hover:bg-slate-100 disabled:opacity-30"><Plus className="h-3.5 w-3.5" /></button>
                  </span>
                </Row>
              )}
              <Row label="Availability">
                <span className={soldOut ? "text-red-600" : lowStock ? "text-amber-600" : "text-green-700"}>
                  {soldOut ? "Sold out" : lowStock ? `Only ${book.stock} left` : "In stock"}
                </span>
              </Row>
              {!soldOut && <Row label="Subtotal"><b className="text-ink">{money(book.price * quantity)}</b></Row>}
            </dl>

            {soldOut ? (
              <p className="mt-6 bg-slate-100 p-3 text-sm text-slate-600">
                This book is out of stock right now.{" "}
                <Link to={`${categoryUrl(book.category || "")}&stock=1`} className="font-semibold text-brand underline">See similar books in stock</Link>
              </p>
            ) : (
              <div className="mt-6 max-w-sm space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => handleAdd(false)} disabled={adding} className={`${button} bg-brand hover:bg-brand-dark`}>
                    {adding ? "Adding..." : "Add To Cart"}
                  </button>
                  <button onClick={() => wishlist.toggle(book.id)} aria-pressed={saved} className={`${button} ${saved ? "bg-ink" : "bg-brand hover:bg-brand-dark"}`}>
                    <Heart className={`h-4 w-4 ${saved ? "fill-white" : ""}`} aria-hidden="true" /> {saved ? "In Wishlist" : "Add To Wishlist"}
                  </button>
                </div>
                <button onClick={() => handleAdd(true)} disabled={adding} className={`${button} w-full bg-ink hover:bg-black`}>Buy It Now</button>
              </div>
            )}

            {error && <p className="mt-4 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="mt-6 space-y-3 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-ink" aria-hidden="true" />
                Delivered in {standard.days[0]}–{standard.days[1]} days, or {express.days[0]}–{express.days[1]} days with express.
              </p>
              <button onClick={share} className="flex items-center gap-2 font-semibold text-ink hover:text-brand">
                <Share2 className="h-4 w-4" aria-hidden="true" /> {shared ? "Link copied" : "Share"}
              </button>
              <Link to="/contact" className="inline-block font-serif font-bold text-ink underline underline-offset-4 hover:text-brand">Let us know about your query!</Link>
            </div>
          </div>
        </div>

        <Tabs book={book} />
        <RelatedBooks book={book} />
      </div>
    </div>
  );
}
