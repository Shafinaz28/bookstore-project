import { Link } from "react-router-dom";
import BookCover from "./BookCover";
import { deliveryWindow, ORDER_STATUS, PAYMENT_METHODS, SHIPPING_METHODS } from "../features/orders/pricing";
import { money } from "../utils/format";

const shortDate = (iso) => new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" });

// Paid / refunded / waiting, for card orders paid online.
function PaymentState({ order }) {
  if (order.paymentStatus === "refunded") {
    return <p className="text-slate-600">Refunded{order.refundedAt && ` on ${shortDate(order.refundedAt)}`}</p>;
  }
  if (order.paymentStatus === "paid") {
    return <p className="font-semibold text-green-700">Paid{order.paidAt && ` on ${shortDate(order.paidAt)}`}</p>;
  }
  if (order.status === "pending_payment") return <p className="font-semibold text-orange-700">Waiting for payment</p>;
  return null;
}

export function StatusBadge({ status = "placed" }) {
  const s = ORDER_STATUS[status] || ORDER_STATUS.placed;
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.className}`}>{s.label}</span>;
}

export function OrderItems({ items }) {
  return (
    <ul className="divide-y">
      {items.map((i) => (
        <li key={i.bookId} className="flex items-center gap-4 py-3">
          <Link to={`/books/${i.bookId}`} className="w-12 shrink-0"><BookCover book={i} className="shadow-none!" /></Link>
          <div className="min-w-0 flex-1">
            <Link to={`/books/${i.bookId}`} className="font-serif font-semibold hover:text-brand">{i.title}</Link>
            <p className="text-sm text-slate-500">{i.author}</p>
            <p className="text-sm">{i.quantity} × {money(i.price)}</p>
          </div>
          <p className="font-semibold">{money(Number(i.price) * i.quantity)}</p>
        </li>
      ))}
    </ul>
  );
}

export function OrderCosts({ order }) {
  const shipping = order.shippingCost;
  return (
    <dl className="space-y-1.5 text-sm">
      {order.subtotal != null && <div className="flex justify-between"><dt className="text-slate-600">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>}
      {shipping != null && <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{shipping === 0 ? "Free" : money(shipping)}</dd></div>}
      <div className="flex justify-between border-t pt-2 text-lg font-bold"><dt>Total</dt><dd>{money(order.total)}</dd></div>
    </dl>
  );
}

// Delivery address, method with estimated dates, and payment.
export function OrderDelivery({ order }) {
  const address = order.shipping;
  const method = SHIPPING_METHODS[order.shippingMethod];
  return (
    <div className="grid gap-5 text-sm sm:grid-cols-3">
      {address && (
        <div>
          <p className="mb-1 font-semibold">Delivering to</p>
          <p>{address.name}</p>
          <p className="text-slate-600">{address.address}</p>
          <p className="text-slate-600">{address.postalCode} {address.city}</p>
          <p className="text-slate-600">{address.phone}</p>
        </div>
      )}
      {method && (
        <div>
          <p className="mb-1 font-semibold">{method.label}</p>
          <p className="text-slate-600">
            {order.status === "cancelled" ? "Not shipping (cancelled)" : `Expected ${deliveryWindow(order.createdAt, order.shippingMethod)}`}
          </p>
        </div>
      )}
      {PAYMENT_METHODS[order.paymentMethod] && (
        <div>
          <p className="mb-1 font-semibold">Payment</p>
          <p className="text-slate-600">{PAYMENT_METHODS[order.paymentMethod]}</p>
          <PaymentState order={order} />
        </div>
      )}
      {order.note && (
        <div>
          <p className="mb-1 font-semibold">Special instructions</p>
          <p className="whitespace-pre-line text-slate-600">{order.note}</p>
        </div>
      )}
    </div>
  );
}
