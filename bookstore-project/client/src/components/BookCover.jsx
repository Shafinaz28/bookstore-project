import { useState } from "react";

const palette = ["#14213d", "#0f5257", "#5b2a4e", "#2f4b2c", "#8a2e1f", "#3d405b"];
const coverColor = (s = "") =>
  palette[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length];

// Shows the real cover when image_url works, otherwise draws a cover from the title and author.
export default function BookCover({ book, className = "" }) {
  const [broken, setBroken] = useState(false);

  if (book.image_url && !broken) {
    return (
      <img src={book.image_url} alt={book.title} onError={() => setBroken(true)}
        className={`aspect-3/4 w-full rounded-md bg-slate-100 object-cover shadow-md ${className}`} />
    );
  }
  return (
    <div className={`relative flex aspect-3/4 w-full flex-col justify-between overflow-hidden rounded-md p-4 pl-6 text-left text-white shadow-md ${className}`}
      style={{ background: coverColor(book.category || book.title) }}>
      <span className="absolute inset-y-0 left-0 w-2.5 bg-black/25" />
      <p className="font-serif text-lg font-semibold leading-tight">{book.title}</p>
      <p className="text-xs text-white/80">{book.author}</p>
    </div>
  );
}
