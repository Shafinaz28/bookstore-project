import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  cancelOrder, fetchOrderById, resumePayment, selectCancelError, selectCancelling, selectCurrentOrder,
} from "../features/orders/ordersSlice";
import { fetchCart } from "../features/cart/cartSlice";
import { money } from "../utils/format";
import { OrderCosts, OrderDelivery, OrderItems, StatusBadge } from "../components/OrderParts";

const STEPS = ["placed", "shipped", "delivered"];
const STEP_LABELS = { placed: "Order placed", shipped: "Shipped", delivered: "Delivered" };

// A card order whose payment isn't finished: send the customer back to Stripe.
function PayNow({ order }) {
  const dispatch = useDispatch();
  const [state, setState] = useState({ busy: false, error: "" });
  const pay = async () => {
    setState({ busy: true, error: "" });
    try {
      const result = await dispatch(resumePayment(order.id)).unwrap();
      if (result.url) return window.location.assign(result.url); // stay "busy" while the browser leaves
      setState({ busy: false, error: "" }); // it was paid after all: the page now shows the paid order
    } catch (error) {
      setState({ busy: false, error });
      dispatch(fetchOrderById(order.id)); // most likely cancelled now, with the books back in the cart
      dispatch(fetchCart());
    }
  };
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-orange-50 p-4 ring-1 ring-orange-200">
      <div className="text-sm">
        <p className="font-semibold text-orange-900">This order isn't paid yet.</p>
        <p className="text-orange-800">Finish paying within 30 minutes of ordering, or it's cancelled and the books go back in your cart.</p>
        {state.error && <p role="alert" className="mt-1 font-semibold text-red-700">{state.error}</p>}
      </div>
      <button onClick={pay} disabled={state.busy}
        className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {state.busy ? "Opening payment..." : `Pay ${money(order.total)} now`}
      </button>
    </div>
  );
}

const stepDate = (order, step) => (step === "placed" ? order.createdAt : order[`${step}At`]);

function Progress({ order }) {
  if (order.status === "cancelled") {
    return (
      <p className="rounded bg-slate-100 p-3 text-sm text-slate-700">
        This order was cancelled
        {order.cancelledAt && ` on ${new Date(order.cancelledAt).toLocaleDateString(undefined, { dateStyle: "medium" })}`}.
        The books went back into stock.
        {order.paymentStatus === "refunded" && ` Your card payment of ${money(order.total)} was refunded; it can take 5–10 days to show on your statement.`}
      </p>
    );
  }
  const reached = STEPS.indexOf(order.status || "placed");
  return (
    <ol className="flex items-center">
      {STEPS.map((step, i) => (
        <li key={step} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
          <div className="flex flex-col items-center gap-1">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${i <= reached ? "bg-green-600 text-white" : "bg-slate-200 text-slate-500"}`}>
              {i <= reached ? "✓" : i + 1}
            </span>
            <span className={`text-xs ${i <= reached ? "font-semibold" : "text-slate-500"}`}>{STEP_LABELS[step]}</span>
            {stepDate(order, step) && (
              <span className="text-[11px] text-slate-500">{new Date(stepDate(order, step)).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
            )}
          </div>
          {i < STEPS.length - 1 && <span className={`mx-2 mb-5 h-0.5 flex-1 ${i < reached ? "bg-green-600" : "bg-slate-200"}`} />}
        </li>
      ))}
    </ol>
  );
}

export default function OrderDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { order, status, error } = useSelector(selectCurrentOrder);
  const cancelling = useSelector(selectCancelling);
  const cancelError = useSelector(selectCancelError);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const request = dispatch(fetchOrderById(id));
    return () => request.abort();
  }, [id, dispatch]);

  const stale = order && String(order.id) !== String(id);
  if (status === "idle" || status === "loading" || stale) return <p className="text-slate-500">Loading...</p>;

  const cancel = async () => {
    if (!confirming) return setConfirming(true);
    await dispatch(cancelOrder(order.id));
    setConfirming(false);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/orders" className="mb-4 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; My orders</Link>
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      {order && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-3 font-serif text-3xl font-bold">Order #{order.id} <StatusBadge status={order.status} /></h1>
              <p className="text-sm text-slate-500">
                Placed {new Date(order.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </div>
            {(order.status === "placed" || order.status === "pending_payment") && (
              <div className="flex items-center gap-2">
                {confirming && !cancelling && (
                  <button onClick={() => setConfirming(false)} className="text-sm font-semibold text-slate-500 hover:text-brand">Keep order</button>
                )}
                <button onClick={cancel} disabled={cancelling}
                  className={`rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-50 ${confirming ? "bg-red-600 text-white hover:bg-red-700" : "text-red-600 ring-1 ring-red-200 hover:ring-red-400"}`}>
                  {cancelling ? "Cancelling..." : confirming ? "Yes, cancel this order" : "Cancel order"}
                </button>
              </div>
            )}
          </div>
          {cancelError && <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{cancelError}</p>}
          {order.status === "pending_payment" && <PayNow order={order} />}
          {confirming && order.paymentStatus === "paid" && (
            <p className="mb-4 rounded bg-slate-100 p-3 text-sm text-slate-700">You paid by card, so cancelling refunds {money(order.total)} to your card.</p>
          )}

          <div className="space-y-5">
            <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200"><Progress order={order} /></section>
            <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200"><OrderDelivery order={order} /></section>
            <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 className="mb-2 font-serif text-xl font-semibold">Items</h2>
              <OrderItems items={order.items} />
              <div className="mt-3 border-t pt-3 sm:ml-auto sm:max-w-xs"><OrderCosts order={order} /></div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
