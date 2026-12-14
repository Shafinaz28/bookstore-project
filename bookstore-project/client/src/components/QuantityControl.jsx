import { useDispatch } from "react-redux";
import { Trash2 } from "lucide-react";
import { removeCartItem, updateCartItem } from "../features/cart/cartSlice";

// − / + for a cart line. At 1, "−" removes the line; "+" stops at the stock level.
export default function QuantityControl({ item, disabled, small = false }) {
  const dispatch = useDispatch();
  const size = small ? "h-7 w-7" : "h-9 w-9";
  const atMax = item.quantity >= item.stock;

  return (
    <div className={`flex items-center rounded-full border border-slate-300 ${small ? "text-sm" : ""}`}>
      <button disabled={disabled}
        onClick={() => dispatch(item.quantity <= 1 ? removeCartItem(item.id) : updateCartItem({ id: item.id, quantity: item.quantity - 1 }))}
        className={`${size} disabled:opacity-40`}
        aria-label={item.quantity <= 1 ? `Remove ${item.title}` : `Decrease quantity of ${item.title}`}>
        {item.quantity <= 1 ? <Trash2 className="mx-auto h-3.5 w-3.5" /> : "-"}
      </button>
      <span className={`${small ? "w-6" : "w-7"} text-center font-semibold`} aria-live="polite">{item.quantity}</span>
      <button disabled={disabled || atMax}
        onClick={() => dispatch(updateCartItem({ id: item.id, quantity: item.quantity + 1 }))}
        className={`${size} disabled:opacity-40`} aria-label={`Increase quantity of ${item.title}`}>+</button>
    </div>
  );
}
