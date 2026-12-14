import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminData, selectAdmin } from "../../features/admin/adminSlice";
import { isSale, ORDER_STATUS } from "../../features/orders/pricing";
import { StatusBadge } from "../../components/OrderParts";
import { money } from "../../utils/format";

const LOW_STOCK = 5;

function Stat({ label, value, note, to }) {
  const body = (
    <>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </>
  );
  const cls = "rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200";
  return to ? <Link to={to} className={`${cls} block hover:ring-brand`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { orders, customers, books, status, error } = useSelector(selectAdmin);

  useEffect(() => { dispatch(fetchAdminData()); }, [dispatch]);

  if (status === "idle" || (status === "loading" && orders.length === 0 && books.length === 0)) return <p className="text-slate-500">Loading...</p>;

  const kept = orders.filter(isSale);
  const revenue = kept.reduce((s, o) => s + Number(o.total), 0);
  const toShip = orders.filter((o) => (o.status || "placed") === "placed");
  const shoppers = customers.filter((c) => c.role !== "admin").length;
  const lowStock = books.filter((b) => b.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock);
  const byStatus = Object.keys(ORDER_STATUS).map((s) => [s, orders.filter((o) => (o.status || "placed") === s).length]);
  const maxCount = Math.max(1, ...byStatus.map(([, n]) => n));

  // Best sellers by copies sold (cancelled and unpaid orders excluded).
  const sold = {};
  kept.forEach((o) => o.items.forEach((i) => {
    sold[i.bookId] = sold[i.bookId] || { title: i.title, author: i.author, copies: 0, revenue: 0 };
    sold[i.bookId].copies += i.quantity;
    sold[i.bookId].revenue += i.quantity * Number(i.price);
  }));
  const bestSellers = Object.entries(sold).sort(([, a], [, b]) => b.copies - a.copies).slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold">Dashboard</h1>
        {error && <p className="mt-3 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue" value={money(revenue)} note={`${kept.length} orders, excluding cancelled and unpaid`} />
        <Stat label="Average order" value={money(kept.length ? revenue / kept.length : 0)} />
        <Stat label="To ship" value={toShip.length} note="Orders waiting" to="/admin/orders?status=placed" />
        <Stat label="Customers" value={shoppers} note={`${books.length} books in the catalogue`} to="/admin/customers" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand hover:underline">View all</Link>
          </div>
          {orders.length === 0 ? <p className="text-sm text-slate-500">No orders yet.</p> : (
            <ul className="divide-y text-sm">
              {orders.slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link to={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand">
                    <span className="min-w-0">
                      <span className="font-semibold">#{o.id}</span> <span className="text-slate-600">{o.customer.name}</span>
                      <span className="block text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
                    </span>
                    <span className="flex items-center gap-3"><StatusBadge status={o.status} /><b>{money(o.total)}</b></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 font-serif text-xl font-semibold">Orders by status</h2>
          <ul className="space-y-3 text-sm">
            {byStatus.map(([s, n]) => (
              <li key={s}>
                <Link to={`/admin/orders?status=${s}`} className="group block">
                  <div className="mb-1 flex justify-between"><span className="font-semibold group-hover:text-brand">{ORDER_STATUS[s].label}</span><span>{n}</span></div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-ink" style={{ width: `${(n / maxCount) * 100}%` }} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-3 font-serif text-xl font-semibold">Best sellers</h2>
          {bestSellers.length === 0 ? <p className="text-sm text-slate-500">No sales yet.</p> : (
            <ol className="divide-y text-sm">
              {bestSellers.map(([bookId, b], i) => (
                <li key={bookId} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0"><span className="mr-2 text-slate-400">{i + 1}.</span><span className="font-semibold">{b.title}</span>
                    <span className="block pl-5 text-xs text-slate-500">{b.author}</span></span>
                  <span className="text-right"><b>{b.copies}</b> sold<span className="block text-xs text-slate-500">{money(b.revenue)}</span></span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Low stock</h2>
            <span className="text-xs text-slate-500">{LOW_STOCK} or fewer copies</span>
          </div>
          {lowStock.length === 0 ? <p className="text-sm text-slate-500">Everything is well stocked.</p> : (
            <ul className="divide-y text-sm">
              {lowStock.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 truncate font-semibold">{b.title}</span>
                  <span className="flex items-center gap-3">
                    <span className={b.stock === 0 ? "font-bold text-red-600" : "text-amber-600"}>{b.stock === 0 ? "Sold out" : `${b.stock} left`}</span>
                    <Link to={`/admin/books/${b.id}/edit`} className="font-semibold text-brand hover:underline">Restock</Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
