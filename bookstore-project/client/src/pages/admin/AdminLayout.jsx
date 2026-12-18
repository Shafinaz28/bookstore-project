import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, LayoutDashboard, Mail, Package, Users } from "lucide-react";

const LINKS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: Package },
  { to: "/admin/books", label: "Books", icon: BookOpen },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/messages", label: "Messages", icon: Mail },
];

// Sidebar on wide screens, a row of tabs on small ones. Admin pages render in the <Outlet />.
export default function AdminLayout() {
  return (
    <div className="grid gap-6 md:grid-cols-[200px_1fr]">
      <aside className="md:sticky md:top-4 md:self-start">
        <p className="mb-2 hidden px-3 text-xs font-bold uppercase tracking-wide text-slate-500 md:block">Admin panel</p>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto rounded-lg bg-white p-2 shadow-sm ring-1 ring-slate-200 md:flex-col">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ${isActive ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100"}`}>
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0"><Outlet /></div>
    </div>
  );
}
