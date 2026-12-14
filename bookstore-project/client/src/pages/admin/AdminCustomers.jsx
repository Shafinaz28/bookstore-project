import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearAdminError, fetchAdminData, selectAdmin, updateUserRole } from "../../features/admin/adminSlice";
import { selectUser } from "../../features/auth/authSlice";
import { money } from "../../utils/format";
import { isSale } from "../../features/orders/pricing";

export default function AdminCustomers() {
  const dispatch = useDispatch();
  const me = useSelector(selectUser);
  const { customers, orders, status, error, actionError } = useSelector(selectAdmin);
  const [q, setQ] = useState("");

  useEffect(() => {
    dispatch(clearAdminError());
    dispatch(fetchAdminData());
  }, [dispatch]);

  // Per-customer order count, spend (cancelled and unpaid excluded) and last order date.
  const stats = useMemo(() => {
    const s = {};
    orders.forEach((o) => {
      const c = (s[o.userId] = s[o.userId] || { orders: 0, spent: 0, last: null });
      if (isSale(o)) { c.orders += 1; c.spent += Number(o.total); }
      if (!c.last || o.createdAt > c.last) c.last = o.createdAt;
    });
    return s;
  }, [orders]);

  if (status === "idle" || (status === "loading" && customers.length === 0)) return <p className="text-slate-500">Loading customers...</p>;

  const needle = q.trim().toLowerCase();
  const rows = customers
    .filter((c) => !needle || c.name.toLowerCase().includes(needle) || c.email.toLowerCase().includes(needle))
    .sort((a, b) => (stats[b.id]?.spent || 0) - (stats[a.id]?.spent || 0));

  return (
    <div>
      <h1 className="mb-1 font-serif text-3xl font-bold">Customers</h1>
      <p className="mb-4 text-sm text-slate-500">{customers.length} accounts, sorted by amount spent.</p>
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      {actionError && <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{actionError}</p>}

      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" aria-label="Search customers"
        className="mb-4 w-full max-w-sm rounded-full border border-slate-200 bg-white px-4 py-2 text-sm" />

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">Customer</th><th className="p-3">Joined</th><th className="p-3 text-right">Orders</th>
              <th className="p-3 text-right">Spent</th><th className="p-3">Last order</th><th className="p-3">Role</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const s = stats[c.id];
              return (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="p-3">
                    <p className="font-semibold">{c.name}{c.id === me.id && <span className="ml-1 text-xs font-normal text-slate-500">(you)</span>}</p>
                    <p className="text-xs text-slate-500">{c.email}</p>
                  </td>
                  <td className="p-3 text-slate-600">{c.createdAt ? new Date(c.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}</td>
                  <td className="p-3 text-right">
                    {s ? <Link to={`/admin/orders?q=${encodeURIComponent(c.email)}`} className="font-semibold text-brand hover:underline">{s.orders}</Link> : 0}
                  </td>
                  <td className="p-3 text-right font-semibold">{money(s?.spent || 0)}</td>
                  <td className="p-3 text-slate-600">{s?.last ? new Date(s.last).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}</td>
                  <td className="p-3">
                    <select value={c.role} disabled={c.id === me.id} aria-label={`Role for ${c.name}`}
                      onChange={(e) => dispatch(updateUserRole({ id: c.id, role: e.target.value }))}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-sm disabled:opacity-60"
                      title={c.id === me.id ? "You can't change your own role" : undefined}>
                      <option value="customer">Customer</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-slate-500">No customers match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
