import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../api/axios";
import { money } from "../utils/format";

export default function Orders() {
  const placedOrderId = useLocation().state?.placedOrderId;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/orders");
        setOrders(data.orders);
      } catch (err) {
        setError(err.response?.data?.message || `Could not load orders: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <p className="text-slate-500">Loading...</p>;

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
          <Link to="/" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Find a book</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} to={`/orders/${o.id}`}
              className="flex items-center justify-between rounded-lg bg-white p-4 shadow-sm ring-1 ring-slate-200 hover:ring-brand">
              <div>
                <p className="font-serif text-lg font-semibold">Order #{o.id}</p>
                <p className="text-sm text-slate-500">{new Date(o.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })}</p>
              </div>
              <p className="text-lg font-bold">{money(o.total_amount)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
