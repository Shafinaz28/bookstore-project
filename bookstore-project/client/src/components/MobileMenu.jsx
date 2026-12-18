import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Package, User, X } from "lucide-react";

// Phone menu: slides in from the left over a dark overlay. "Categories" and "Pages" open a sub-list
// with a back button; the grey footer holds the account links.
// items: [{ label, to?, active?, sub?: [{ key, label, to, extra? }] }]
export default function MobileMenu({ items, user, onClose }) {
  const [sub, setSub] = useState(null); // label of the open sub-list

  // Esc closes; the page behind doesn't scroll while the menu is open.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const open = items.find((i) => i.label === sub);
  const row = (active) => `flex w-full items-center justify-between px-6 py-3 text-left text-[15px] ${active ? "bg-slate-100 text-brand" : "text-ink hover:bg-slate-50"}`;

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="fade-in absolute inset-0 bg-black/50" onClick={onClose} />
      <nav className="drawer-left absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-xl">
        <div className="flex items-center px-4 py-4">
          {open ? (
            <button onClick={() => setSub(null)} className="flex items-center gap-2 p-1 text-sm font-semibold">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" /> {open.label}
            </button>
          ) : (
            <button onClick={onClose} aria-label="Close menu" className="p-1"><X className="h-6 w-6" strokeWidth={1.5} /></button>
          )}
        </div>

        <ul key={sub || "main"} className="fade-in flex-1 overflow-y-auto py-4">
          {open ? (
            open.sub.map((s) => (
              <li key={s.key}>
                <Link to={s.to} onClick={onClose} className={row(false)}>
                  {s.label} {s.extra != null && <span className="text-xs text-slate-400">{s.extra}</span>}
                </Link>
              </li>
            ))
          ) : (
            items.map((i) => (
              <li key={i.label}>
                {i.sub ? (
                  <button onClick={() => setSub(i.label)} className={row(i.active)}>
                    {i.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <Link to={i.to} onClick={onClose} aria-current={i.active ? "page" : undefined} className={row(i.active)}>{i.label}</Link>
                )}
              </li>
            ))
          )}
        </ul>

        <div className="space-y-4 bg-slate-100 px-6 py-6 text-sm font-semibold">
          {user ? (
            <>
              <Link to="/profile" onClick={onClose} className="flex items-center gap-3"><User className="h-5 w-5" aria-hidden="true" /> My account</Link>
              <Link to="/orders" onClick={onClose} className="flex items-center gap-3"><Package className="h-5 w-5" aria-hidden="true" /> My orders</Link>
            </>
          ) : (
            <Link to="/login" onClick={onClose} className="flex items-center gap-3"><User className="h-5 w-5" aria-hidden="true" /> Log in</Link>
          )}
        </div>
      </nav>
    </div>
  );
}
