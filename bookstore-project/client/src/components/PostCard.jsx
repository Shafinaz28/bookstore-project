import { Link } from "react-router-dom";
import { CalendarDays, Newspaper, User } from "lucide-react";
import Photo from "./Photo";
import { postDate } from "../features/blog/posts";

// Picture, author · date, title, excerpt and "Read More". Used on the home page and the Blog page.
export default function PostCard({ post }) {
  const to = `/blog/${post.slug}`;
  return (
    <article>
      <Link to={to} className="block aspect-16/10 overflow-hidden bg-cream">
        <Photo src={`/images/blog/${post.slug}.jpg`} alt="" className="h-full w-full object-cover transition duration-300 hover:scale-105"
          fallback={<div className="flex h-full items-center justify-center"><Newspaper className="h-12 w-12 text-brand/40" strokeWidth={1.25} aria-hidden="true" /></div>} />
      </Link>
      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" aria-hidden="true" /> {post.author}</span>
        <span className="text-slate-300" aria-hidden="true">|</span>
        <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {postDate(post.date)}</span>
      </p>
      <h3 className="mt-2 font-serif text-lg font-bold leading-snug"><Link to={to} className="hover:text-brand">{post.title}</Link></h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-500">{post.excerpt}</p>
      <Link to={to} className="mt-4 inline-block bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-dark">Read More</Link>
    </article>
  );
}
