import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminOrder, selectAdmin, selectAdminOrder } from "../../features/admin/adminSlice";
import { OrderCosts, OrderDelivery, OrderItems, StatusBadge } from "../../components/OrderParts";
import StatusActions from "../../components/StatusActions";

const fmt = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function AdminOrderDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { order, status, error } = useSelector(selectAdminOrder);
  const { actionError } = useSelector(selectAdmin);

  useEffect(() => {
    const request = dispatch(fetchAdminOrder(id));
    return () => request.abort();
  }, [id, dispatch]);

  const stale = order && String(order.id) !== String(id);
  if (status === "idle" || status === "loading" || stale) return <p className="text-slate-500">Loading...</p>;

  const history = order && [
    ["Placed", order.createdAt],
    ["Paid by card", order.paidAt],
    ["Shipped", order.shippedAt],
    ["Delivered", order.deliveredAt],
    ["Cancelled", order.cancelledAt],
    ["Refunded", order.refundedAt],
  ].filter(([, at]) => at).sort((a, b) => a[1].localeCompare(b[1]));

  return (
    <div>
      <Link to="/admin/orders" className="mb-4 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; All orders</Link>
      {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {order && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-3 font-serif text-3xl font-bold">Order #{order.id} <StatusBadge status={order.status} /></h1>
              <p className="text-sm text-slate-500">Placed {fmt(order.createdAt)}</p>
            </div>
            <StatusActions order={order} />
          </div>
          {actionError && <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{actionError}</p>}

          <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
            <div className="space-y-5">
              <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200"><OrderDelivery order={order} /></section>
              <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <h2 className="mb-2 font-serif text-xl font-semibold">Items</h2>
                <OrderItems items={order.items} />
                <div className="mt-3 border-t pt-3 sm:ml-auto sm:max-w-xs"><OrderCosts order={order} /></div>
              </section>
            </div>
            <aside className="space-y-5">
              <section className="rounded-lg bg-white p-5 text-sm shadow-sm ring-1 ring-slate-200">
                <h2 className="mb-2 font-serif text-lg font-semibold">Customer</h2>
                <p className="font-semibold">{order.customer.name}</p>
                {order.customer.email && <a href={`mailto:${order.customer.email}`} className="text-brand hover:underline">{order.customer.email}</a>}
                {order.shipping?.phone && <p className="text-slate-600">{order.shipping.phone}</p>}
                <Link to={`/admin/orders?q=${encodeURIComponent(order.customer.email || order.customer.name)}`}
                  className="mt-2 block text-xs font-semibold text-slate-500 hover:text-brand">All orders from this customer &rarr;</Link>
              </section>
              <section className="rounded-lg bg-white p-5 text-sm shadow-sm ring-1 ring-slate-200">
                <h2 className="mb-2 font-serif text-lg font-semibold">History</h2>
                <ol className="space-y-2">
                  {history.map(([label, at]) => (
                    <li key={label} className="flex justify-between gap-3"><span className="font-semibold">{label}</span><span className="text-slate-500">{fmt(at)}</span></li>
                  ))}
                </ol>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
