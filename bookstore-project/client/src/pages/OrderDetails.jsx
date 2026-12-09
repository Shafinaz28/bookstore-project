import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { money } from "../utils/format";

export default function OrderDetails() {
  const { id } = useParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/orders/${id}/items`);
        setItems(data.items);
      } catch (err) {
        setError(err.response?.data?.message || `Could not load order: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const total = items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);

  if (loading) return <p className="text-slate-500">Loading...</p>;

  return (
    <div>
      <Link to="/orders" className="mb-4 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; My orders</Link>
      <h1 className="mb-5 font-serif text-3xl font-bold">Order #{id}</h1>
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {!error && (
        <div className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
          {items.map((i) => (
            <div key={i.id} className="flex items-center justify-between border-b p-4">
              <div>
                <p className="font-serif text-lg font-semibold">{i.title}</p>
                <p className="text-sm text-slate-500">{i.author}</p>
                <p className="text-sm">{i.quantity} x {money(i.price)}</p>
              </div>
              <p className="font-bold">{money(Number(i.price) * i.quantity)}</p>
            </div>
          ))}
          <div className="flex items-center justify-between bg-slate-50 p-4 text-lg font-bold">
            <span>Total</span><span>{money(total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
