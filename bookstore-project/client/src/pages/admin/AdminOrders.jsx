import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearAdminError, fetchAdminData, selectAdmin } from "../../features/admin/adminSlice";
import { PAYMENT_METHODS } from "../../features/orders/pricing";
import { StatusBadge } from "../../components/OrderParts";
import StatusActions from "../../components/StatusActions";
import { money } from "../../utils/format";

const PER_PAGE = 10;
const TABS = [
  ["", "All"],
  ["pending_payment", "Awaiting payment"],
  ["placed", "To ship"],
  ["shipped", "Shipped"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
];
const SORTS = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  total_desc: (a, b) => b.total - a.total,
  total_asc: (a, b) => a.total - b.total,
};

// Matches order number ("12" or "#12"), customer name/email, or a book title.
const matches = (order, q) => {
  if (!q) return true;
  const needle = q.toLowerCase().replace(/^#/, "");
  return String(order.id) === needle
    || order.customer.name.toLowerCase().includes(needle)
    || order.customer.email.toLowerCase().includes(needle)
    || order.items.some((i) => i.title.toLowerCase().includes(needle));
};

export default function AdminOrders() {
  const dispatch = useDispatch();
  const { orders, status, error, actionError } = useSelector(selectAdmin);
  const [params, setParams] = useSearchParams();
  const tab = params.get("status") || "";
  const q = params.get("q") || "";
  const sort = SORTS[params.get("sort")] ? params.get("sort") : "newest";
  const page = Math.max(1, Math.floor(Number(params.get("page"))) || 1);

  useEffect(() => {
    dispatch(clearAdminError());
    dispatch(fetchAdminData());
  }, [dispatch]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  const searched = useMemo(() => orders.filter((o) => matches(o, q.trim())), [orders, q]);
  const counts = useMemo(() => {
    const c = { "": searched.length };
    searched.forEach((o) => { c[o.status || "placed"] = (c[o.status || "placed"] || 0) + 1; });
    return c;
  }, [searched]);
  const filtered = searched.filter((o) => !tab || (o.status || "placed") === tab).sort(SORTS[sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const shownPage = Math.min(page, totalPages);
  const rows = filtered.slice((shownPage - 1) * PER_PAGE, shownPage * PER_PAGE);

  if (status === "idle" || (status === "loading" && orders.length === 0)) return <p className="text-slate-500">Loading orders...</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">Orders</h1>
          <p className="text-sm text-slate-500">{orders.length} orders in total{counts.placed ? `, ${counts.placed} waiting to ship` : ""}.</p>
        </div>
        <button onClick={() => dispatch(fetchAdminData())} disabled={status === "loading"}
          className="rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-slate-300 hover:ring-brand disabled:opacity-50">
          {status === "loading" ? "Refreshing..." : "Refresh"}
        </button>
      </div>
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      {actionError && <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{actionError}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input type="search" value={q} onChange={(e) => update({ q: e.target.value })} aria-label="Search orders"
          placeholder="Search order #, customer or book" className="min-w-60 flex-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm" />
        <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })} aria-label="Sort orders"
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="total_desc">Total: high to low</option>
          <option value="total_asc">Total: low to high</option>
        </select>
      </div>

      <div role="tablist" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key || "all"} role="tab" aria-selected={tab === key} onClick={() => update({ status: key })}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ${tab === key ? "bg-ink text-white ring-ink" : "bg-white text-slate-600 ring-slate-200 hover:ring-brand"}`}>
            {label} <span className="opacity-60">({counts[key] || 0})</span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th>
              <th className="p-3 text-right">Total</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => {
              const count = o.items.reduce((s, i) => s + i.quantity, 0);
              return (
                <tr key={o.id} className="border-b align-top last:border-0 hover:bg-slate-50">
                  <td className="p-3">
                    <Link to={`/admin/orders/${o.id}`} className="font-semibold text-brand hover:underline">#{o.id}</Link>
                    <p className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold">{o.customer.name}</p>
                    <p className="text-xs text-slate-500">{o.customer.email}</p>
                  </td>
                  <td className="max-w-56 p-3">
                    <p className="truncate">{o.items.map((i) => i.title).join(", ")}</p>
                    <p className="text-xs text-slate-500">{count} {count === 1 ? "book" : "books"} · {PAYMENT_METHODS[o.paymentMethod] || "—"}</p>
                  </td>
                  <td className="p-3 text-right font-semibold">{money(o.total)}</td>
                  <td className="p-3"><StatusBadge status={o.status} /></td>
                  <td className="p-3"><StatusActions order={o} compact /></td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan="6" className="p-8 text-center text-slate-500">
                {orders.length === 0 ? "No orders yet." : "No orders match these filters."}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <p className="text-slate-500">
            Showing {(shownPage - 1) * PER_PAGE + 1}–{Math.min(shownPage * PER_PAGE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-2">
            <button disabled={shownPage <= 1} onClick={() => update({ page: String(shownPage - 1) })}
              className="rounded-full px-4 py-1.5 font-semibold ring-1 ring-slate-200 disabled:opacity-40">&lsaquo; Prev</button>
            <span>Page {shownPage} of {totalPages}</span>
            <button disabled={shownPage >= totalPages} onClick={() => update({ page: String(shownPage + 1) })}
              className="rounded-full px-4 py-1.5 font-semibold ring-1 ring-slate-200 disabled:opacity-40">Next &rsaquo;</button>
          </div>
        </div>
      )}
    </div>
  );
}
