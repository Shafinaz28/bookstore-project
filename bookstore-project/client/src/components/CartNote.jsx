import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ChevronDown } from "lucide-react";
import { selectCart, setCartNote } from "../features/cart/cartSlice";

// "Order special instructions ▾": opens a note box. The note is sent with the order at checkout.
export default function CartNote() {
  const dispatch = useDispatch();
  const note = useSelector(selectCart).note;
  const [open, setOpen] = useState(Boolean(note));
  const change = (e) => {
    dispatch(setCartNote(e.target.value));
    sessionStorage.setItem("cart-note", e.target.value);
  };
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-ink">
        Order special instructions <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <textarea value={note} onChange={change} rows={3} maxLength={500} aria-label="Order special instructions"
          placeholder="e.g. Please leave the parcel with the security guard."
          className="mt-2 w-full border border-slate-300 p-3 text-sm outline-none focus:border-brand" />
      )}
    </div>
  );
}
