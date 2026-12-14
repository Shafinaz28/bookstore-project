import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import useLogout from "../features/auth/useLogout";

// "Hi, Name ▾" button with Profile / My orders / Manage books / Log out.
export default function AccountMenu({ user }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const logout = useLogout();

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const item = "block w-full px-4 py-2 text-left hover:bg-slate-100";

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}
        className="flex items-center gap-1 rounded-full px-2 py-1 hover:bg-slate-100">
        <span className="hidden sm:inline">Hi, <b>{user.name.split(" ")[0]}</b></span>
        <span className="sm:hidden font-semibold">Account</span>
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-52 overflow-hidden rounded-lg bg-white py-1 text-sm shadow-lg ring-1 ring-slate-200">
          <p className="truncate border-b px-4 py-2 text-xs text-slate-500">{user.email}</p>
          <Link role="menuitem" to="/profile" onClick={close} className={item}>My profile</Link>
          <Link role="menuitem" to="/orders" onClick={close} className={item}>My orders</Link>
          {user.role === "admin" && <Link role="menuitem" to="/admin" onClick={close} className={item}>Admin panel</Link>}
          <button role="menuitem" onClick={() => { close(); logout(); }} className={`${item} border-t font-semibold text-red-600`}>Log out</button>
        </div>
      )}
    </div>
  );
}
