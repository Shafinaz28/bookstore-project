import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Award } from "lucide-react";
import BookTile from "./BookTile";
import Photo from "./Photo";

// "Best Author of the Week". Fill these in to choose the author and add their details;
// anything left empty is simply not shown. Keep it true: only real quotes and awards.
const FEATURED_AUTHOR = {
  name: "",     // exactly as on the books, e.g. "Ursula K. Le Guin". Empty: the author with the most books.
  photo: "",    // e.g. "/images/authors/le-guin.jpg" (a file in client/public). Empty: their initials.
  bio: "",      // a short quote or line about them
  awards: [],   // e.g. ["Hugo Award", "Nebula Award"]
  links: [],    // e.g. [{ label: "Website", url: "https://..." }]
};

const PER_PAGE = 2;
const initials = (name) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function FeaturedAuthor({ books }) {
  const [page, setPage] = useState(0);

  const { name, list } = useMemo(() => {
    const byAuthor = {};
    books.forEach((b) => b.author && (byAuthor[b.author] ||= []).push(b));
    const chosen = byAuthor[FEATURED_AUTHOR.name]
      ? FEATURED_AUTHOR.name
      // Most books; on a tie, the one with the newest book (books arrive newest first).
      : Object.keys(byAuthor).sort((a, b) => byAuthor[b].length - byAuthor[a].length)[0];
    return { name: chosen, list: byAuthor[chosen] || [] };
  }, [books]);

  if (!name) return null;
  const custom = name === FEATURED_AUTHOR.name ? FEATURED_AUTHOR : {};
  const pages = Math.ceil(list.length / PER_PAGE);
  const current = Math.min(page, pages - 1);
  const shown = list.slice(current * PER_PAGE, current * PER_PAGE + PER_PAGE);

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="text-center font-serif text-xl font-bold uppercase tracking-wide">Best Author of the Week</h2>
      <span className="mx-auto mt-3 block h-0.5 w-10 bg-brand" aria-hidden="true" />

      <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
        {/* The author's books, two at a time; the dots sit level with the bottom of the photo */}
        <div className="flex flex-col justify-between gap-5">
          <ul key={current} className="fade-in grid grid-cols-2 items-start gap-5">
            {shown.map((b) => <li key={b.id}><BookTile book={b} /></li>)}
          </ul>
          {pages > 1 && (
            <div className="flex justify-center gap-1.5">
              {Array.from({ length: pages }, (_, n) => (
                <button key={n} onClick={() => setPage(n)} aria-label={`Books page ${n + 1}`} aria-current={n === current}
                  className={`h-2 rounded-full transition-all ${n === current ? "w-5 bg-brand" : "w-2 bg-slate-300"}`} />
              ))}
            </div>
          )}
        </div>

        {/* Photo, or initials until a photo is set */}
        <div className="aspect-4/5 overflow-hidden bg-brand md:aspect-auto md:min-h-80">
          {(() => {
            const fallback = <div className="flex h-full items-center justify-center font-serif text-7xl font-bold text-white/90">{initials(name)}</div>;
            return custom.photo ? <Photo src={custom.photo} alt={name} className="h-full w-full object-cover" fallback={fallback} /> : fallback;
          })()}
        </div>

        <div className="self-center md:col-span-2 lg:col-span-1">
          <p className="font-serif text-xl font-bold">
            {name} <span className="font-sans text-xs font-medium text-brand">· Author</span>
          </p>
          {custom.bio ? (
            <p className="mt-3 text-sm italic leading-relaxed text-slate-500">“{custom.bio}”</p>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              {list.length} {list.length === 1 ? "book" : "books"} in our store.
            </p>
          )}
          <Link to={`/?search=${encodeURIComponent(name)}`} className="mt-3 inline-block text-sm font-medium text-brand underline-offset-4 hover:underline">
            See all books by {name} →
          </Link>

          {custom.awards?.length > 0 && (
            <>
              <p className="mt-6 font-serif font-bold">Awards</p>
              <ul className="mt-3 grid grid-cols-3 gap-3">
                {custom.awards.map((a) => (
                  <li key={a} className="flex flex-col items-center gap-1 text-center text-[11px] leading-tight text-slate-600">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 ring-1 ring-amber-300">
                      <Award className="h-6 w-6 text-amber-500" strokeWidth={1.5} aria-hidden="true" />
                    </span>
                    {a}
                  </li>
                ))}
              </ul>
            </>
          )}

          {custom.links?.length > 0 && (
            <p className="mt-5 flex flex-wrap gap-4 text-sm">
              {custom.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="text-slate-600 underline-offset-4 hover:text-brand hover:underline">{l.label}</a>
              ))}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
