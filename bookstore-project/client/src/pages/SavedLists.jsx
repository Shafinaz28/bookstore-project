import { Link } from "react-router-dom";
import { X } from "lucide-react";
import PageBanner from "../components/PageBanner";
import BookTile from "../components/BookTile";
import BookCover from "../components/BookCover";
import useAddToCart from "../features/cart/useAddToCart";
import { COMPARE, WISHLIST, useSavedBooks, useSavedList } from "../features/lists/savedLists";
import { discountPercent, money } from "../utils/format";

function Empty({ text }) {
  return (
    <div className="py-10 text-center">
      <p className="text-slate-500">{text}</p>
      <Link to="/?all=1" className="mt-6 inline-block bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">Browse books</Link>
    </div>
  );
}

const removeBtn = "inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-700";

export function Wishlist() {
  const list = useSavedList(WISHLIST);
  const { books, status } = useSavedBooks(list);
  const loading = list.ids.length > 0 && (status === "idle" || status === "loading");

  return (
    <div>
      <PageBanner title="Wishlist" />
      <div className="mx-auto max-w-6xl px-4 py-16">
        {loading ? <p className="text-center text-slate-500">Loading...</p> : books.length === 0 ? (
          <Empty text="Your wishlist is empty. Tap the heart on any book to save it here." />
        ) : (
          <>
            <div className="mb-8 flex items-center justify-between">
              <p className="text-sm text-slate-600">{books.length} {books.length === 1 ? "book" : "books"} saved</p>
              <button onClick={list.clear} className={removeBtn}>Clear wishlist</button>
            </div>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {books.map((b) => (
                <li key={b.id}>
                  <BookTile book={b} />
                  <p className="mt-2 text-center">
                    <button onClick={() => list.remove(b.id)} className={removeBtn}><X className="h-3.5 w-3.5" aria-hidden="true" /> Remove</button>
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function CompareAddButton({ book }) {
  const { add, status } = useAddToCart();
  const soldOut = book.stock <= 0;
  return (
    <button onClick={() => add(book)} disabled={soldOut || status === "adding"}
      className="w-full bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
      {soldOut ? "Sold out" : status === "adding" ? "Adding..." : status === "added" ? "Added" : "Add to cart"}
    </button>
  );
}

const ROWS = [
  ["Author", (b) => b.author],
  ["Price", (b) => <>{money(b.price)}{discountPercent(b) > 0 && <s className="ml-2 text-slate-400">{money(b.mrp)}</s>}</>],
  ["Category", (b) => b.category],
  ["Publisher", (b) => b.publisher],
  ["Pages", (b) => b.pages],
  ["Language", (b) => b.language],
  ["First published", (b) => b.published_year],
  ["Availability", (b) => (b.stock > 0 ? <span className="text-green-700">In stock</span> : <span className="text-slate-500">Sold out</span>)],
];

export function Compare() {
  const list = useSavedList(COMPARE);
  const { books, status } = useSavedBooks(list);
  const loading = list.ids.length > 0 && (status === "idle" || status === "loading");
  const cell = "border border-slate-200 p-3 align-top";

  return (
    <div>
      <PageBanner title="Compare" />
      <div className="mx-auto max-w-6xl px-4 py-16">
        {loading ? <p className="text-center text-slate-500">Loading...</p> : books.length === 0 ? (
          <Empty text={`Nothing to compare yet. Add up to ${list.max} books with the compare button on any book.`} />
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-slate-600">Comparing {books.length} of up to {list.max} books</p>
              <button onClick={list.clear} className={removeBtn}>Clear all</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <tbody>
                  <tr>
                    <th className={`${cell} w-36 bg-slate-50 text-left font-serif`} scope="row">Book</th>
                    {books.map((b) => (
                      <td key={b.id} className={`${cell} text-center`}>
                        <Link to={`/books/${b.id}`} className="mx-auto block w-28"><BookCover book={b} className="aspect-2/3! rounded-none! shadow-none!" /></Link>
                        <Link to={`/books/${b.id}`} className="mt-3 block font-serif font-bold hover:text-brand">{b.title}</Link>
                        <button onClick={() => list.remove(b.id)} className={`${removeBtn} mt-2`}><X className="h-3.5 w-3.5" aria-hidden="true" /> Remove</button>
                      </td>
                    ))}
                  </tr>
                  {ROWS.map(([label, value]) => (
                    <tr key={label}>
                      <th className={`${cell} bg-slate-50 text-left font-serif`} scope="row">{label}</th>
                      {books.map((b) => <td key={b.id} className={`${cell} text-center text-slate-700`}>{value(b) ?? "—"}</td>)}
                    </tr>
                  ))}
                  <tr>
                    <th className={`${cell} bg-slate-50`} scope="row"><span className="sr-only">Buy</span></th>
                    {books.map((b) => <td key={b.id} className={cell}><CompareAddButton book={b} /></td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
