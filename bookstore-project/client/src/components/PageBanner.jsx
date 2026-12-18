import { Link } from "react-router-dom";
import Photo from "./Photo";

// Wide strip at the top of a page: picture (public/images/collection-banner.jpg) with a title and a breadcrumb
// Home / crumb (crumb defaults to the title).
export default function PageBanner({ title, crumb = title }) {
  return (
    <div className="relative overflow-hidden bg-cream">
      <Photo src="/images/collection-banner.jpg" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-white/50" />
      <div className="relative px-4 py-14 text-center">
        <h1 className="font-serif text-3xl font-bold">{title}</h1>
        <nav aria-label="Breadcrumb" className="mt-2 text-xs text-slate-600">
          <Link to="/" className="hover:text-brand">Home</Link> <span className="mx-1.5 text-slate-400">/</span> {crumb}
        </nav>
      </div>
    </div>
  );
}
