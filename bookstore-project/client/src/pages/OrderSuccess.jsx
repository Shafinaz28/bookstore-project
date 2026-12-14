import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { confirmPayment, fetchOrderById, selectCurrentOrder } from "../features/orders/ordersSlice";
import { deliveryWindow } from "../features/orders/pricing";
import { OrderCosts, OrderDelivery, OrderItems } from "../components/OrderParts";

export default function OrderSuccess() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { order, status, error } = useSelector(selectCurrentOrder);
  const fromStripe = useSearchParams()[0].has("session_id"); // Stripe adds this when it sends the customer back
  const [checks, setChecks] = useState(0);

  // Coming back from Stripe, ask the server to confirm the payment; otherwise just load the order.
  useEffect(() => {
    const request = dispatch(fromStripe ? confirmPayment(id) : fetchOrderById(id));
    window.scrollTo(0, 0);
    return () => request.abort();
  }, [id, fromStripe, dispatch]);

  // Stripe can take a few seconds to confirm. Check again every 3 seconds, for up to a minute.
  const waiting = order && String(order.id) === String(id) && order.status === "pending_payment";
  useEffect(() => {
    if (!waiting || checks >= 20) return;
    const timer = setTimeout(() => { dispatch(confirmPayment(id)); setChecks((n) => n + 1); }, 3000);
    return () => clearTimeout(timer);
  }, [waiting, checks, id, dispatch]);

  const stale = order && String(order.id) !== String(id);
  if (status === "idle" || status === "loading" || stale) return <p className="text-slate-500">Loading...</p>;
  if (!order) return <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>;

  const count = order.items.reduce((s, i) => s + i.quantity, 0);

  if (order.status === "cancelled" && fromStripe) {
    return (
      <div className="mx-auto max-w-xl rounded-lg bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <XCircle className="mx-auto h-14 w-14 text-red-500" aria-hidden="true" />
        <h1 className="mt-3 font-serif text-3xl font-bold">Payment didn't go through</h1>
        <p className="mt-2 text-slate-600">Order <b>#{order.id}</b> was cancelled and you were not charged. Its books are back in your cart.</p>
        <Link to="/checkout" className="mt-6 inline-block rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Try again</Link>
      </div>
    );
  }

  if (waiting) {
    return (
      <div className="mx-auto max-w-xl rounded-lg bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <Clock className="mx-auto h-14 w-14 text-orange-500" aria-hidden="true" />
        <h1 className="mt-3 font-serif text-3xl font-bold">Confirming your payment...</h1>
        <p role="status" className="mt-2 text-slate-600">
          {checks < 20
            ? <>We're waiting for the card payment for order <b>#{order.id}</b> to be confirmed. This usually takes a few seconds.</>
            : <>The payment for order <b>#{order.id}</b> isn't confirmed yet. We'll update the order as soon as it is; you can check it under My orders.</>}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={`/orders/${order.id}`} className="rounded-full px-6 py-2.5 font-semibold ring-1 ring-slate-300 hover:ring-brand">View order</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-lg bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" aria-hidden="true" />
        <h1 className="mt-3 font-serif text-3xl font-bold">Thank you{order.shipping?.name ? `, ${order.shipping.name.split(" ")[0]}` : ""}!</h1>
        <p className="mt-2 text-slate-600">
          Your order <b>#{order.id}</b> is placed{order.paymentStatus === "paid" ? " and paid" : ""}: {count} {count === 1 ? "book" : "books"} on the way.
        </p>
        {order.shippingMethod && order.status !== "cancelled" && (
          <p className="mt-4 inline-block rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-800">
            Expected delivery: {deliveryWindow(order.createdAt, order.shippingMethod)}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={`/orders/${order.id}`} className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">View order</Link>
          <Link to="/orders" className="rounded-full px-6 py-2.5 font-semibold ring-1 ring-slate-300 hover:ring-brand">My orders</Link>
          <Link to="/?all=1" className="rounded-full px-6 py-2.5 font-semibold text-slate-600 hover:text-brand">Continue shopping</Link>
        </div>
      </div>

      <div className="mt-6 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <OrderDelivery order={order} />
      </div>

      <div className="mt-6 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-2 font-serif text-xl font-semibold">Order summary</h2>
        <OrderItems items={order.items} />
        <div className="mt-3 border-t pt-3"><OrderCosts order={order} /></div>
      </div>
    </div>
  );
}
