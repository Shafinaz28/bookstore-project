import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchOrders, selectOrders } from "../features/orders/ordersSlice";
import { deliveryWindow } from "../features/orders/pricing";
import BookCover from "../components/BookCover";
import { StatusBadge } from "../components/OrderParts";
import { money } from "../utils/format";

const TABS = {
  all: { label: "All", match: () => true },
  active: { label: "Active", match: (o) => ["pending_payment", "placed", "shipped"].includes(o.status) },
  delivered: { label: "Delivered", match: (o) => o.status === "delivered" },
  cancelled: { label: "Cancelled", match: (o) => o.status === "cancelled" },
};

function OrderCard({ order }) {
  const count = order.items.reduce((s, i) => s + i.quantity, 0);
  const shown = order.items.slice(0, 4);
  const active = order.status === "placed" || order.status === "shipped";

  return (
    <Link to={`/orders/${order.id}`} className="block rounded-lg bg-white shadow-sm ring-1 ring-slate-200 transition hover:ring-brand">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3 text-sm">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="font-serif text-lg font-semibold">Order #{order.id}</span>
          <span className="text-slate-500">{new Date(order.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
          <StatusBadge status={order.status} />
        </div>
        <span className="text-lg font-bold">{money(order.total)}</span>
      </div>
      <div className="flex items-center gap-4 p-4">
        <div className="flex shrink-0 gap-2">
          {shown.map((i) => (
            <div key={i.bookId} className="w-11"><BookCover book={i} className="shadow-none!" /></div>
          ))}
          {order.items.length > shown.length && (
            <div className="flex w-11 items-center justify-center rounded-md bg-slate-100 text-sm font-semibold text-slate-500">
              +{order.items.length - shown.length}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-semibold">{order.items.map((i) => i.title).join(", ")}</p>
          <p className="text-slate-500">
            {count} {count === 1 ? "book" : "books"}
            {active && order.shippingMethod && <> · Arrives {deliveryWindow(order.createdAt, order.shippingMethod)}</>}
            {order.status === "pending_payment" && <> · <span className="font-semibold text-orange-700">Payment not finished</span></>}
          </p>
        </div>
        <span className="hidden text-sm font-semibold text-brand sm:inline">View details &rarr;</span>
      </div>
    </Link>
  );
}

export default function Orders() {
  const placedOrderId = useLocation().state?.placedOrderId;
  const dispatch = useDispatch();
  const { items: orders, status, error } = useSelector(selectOrders);
  const [tab, setTab] = useState("all");

  useEffect(() => { dispatch(fetchOrders()); }, [dispatch]);

  if (status === "idle" || (status === "loading" && orders.length === 0)) return <p className="text-slate-500">Loading...</p>;

  const visible = orders.filter(TABS[tab].match);

  return (
    <div>
      <h1 className="mb-5 font-serif text-3xl font-bold">My orders</h1>
      {placedOrderId && (
        <p className="mb-4 rounded bg-green-100 p-3 text-sm text-green-800">Order #{placedOrderId} placed. Thank you!</p>
      )}
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {orders.length === 0 && !error ? (
        <div className="rounded-lg bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
          <p className="mb-4 text-slate-500">You haven't ordered anything yet.</p>
          <Link to="/?all=1" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Find a book</Link>
        </div>
      ) : (
        <>
          <div role="tablist" aria-label="Filter orders" className="mb-4 flex flex-wrap gap-2">
            {Object.entries(TABS).map(([key, t]) => {
              const n = orders.filter(t.match).length;
              return (
                <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ${tab === key ? "bg-ink text-white ring-ink" : "bg-white text-slate-600 ring-slate-200 hover:ring-brand"}`}>
                  {t.label} <span className="opacity-60">({n})</span>
                </button>
              );
            })}
          </div>
          {visible.length === 0 ? (
            <p className="rounded-lg bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">No {TABS[tab].label.toLowerCase()} orders.</p>
          ) : (
            <div className="space-y-4">
              {visible.map((o) => <OrderCard key={o.id} order={o} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
