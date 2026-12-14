import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectAdmin, updateOrderStatus } from "../features/admin/adminSlice";
import { NEXT_STATUS } from "../features/orders/pricing";

const LABELS = { shipped: "Mark shipped", delivered: "Mark delivered", cancelled: "Cancel" };

// Buttons for an order's next allowed statuses. Cancelling asks for a second click.
export default function StatusActions({ order, compact = false }) {
  const dispatch = useDispatch();
  const { busyIds } = useSelector(selectAdmin);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const busy = busyIds.includes(order.id);
  const next = NEXT_STATUS[order.status || "placed"] || [];

  if (next.length === 0) return <span className="text-xs text-slate-400">No actions</span>;

  const go = (status) => {
    if (status === "cancelled" && !confirmCancel) return setConfirmCancel(true);
    setConfirmCancel(false);
    dispatch(updateOrderStatus({ id: order.id, status }));
  };
  const size = compact ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm";

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {next.map((status) => (
        <button key={status} onClick={() => go(status)} disabled={busy}
          className={`rounded-full font-semibold disabled:opacity-50 ${size} ${
            status === "cancelled"
              ? confirmCancel ? "bg-red-600 text-white hover:bg-red-700" : "text-red-600 ring-1 ring-red-200 hover:ring-red-400"
              : "bg-ink text-white hover:opacity-90"}`}>
          {busy ? "Saving..." : status === "cancelled" && confirmCancel ? (order.paymentStatus === "paid" ? "Confirm cancel & refund" : "Confirm cancel") : LABELS[status]}
        </button>
      ))}
      {confirmCancel && !busy && (
        <button onClick={() => setConfirmCancel(false)} className="text-xs font-semibold text-slate-500 hover:text-brand">Keep</button>
      )}
    </div>
  );
}
