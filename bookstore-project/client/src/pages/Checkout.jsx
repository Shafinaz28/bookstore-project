import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearCartError, fetchCart, placeOrder, selectCart, selectCartTotal } from "../features/cart/cartSlice";
import { abandonPayment, fetchPaymentConfig, selectCardPayments } from "../features/orders/ordersSlice";
import { selectUser } from "../features/auth/authSlice";
import {
  CHECKOUT_PAYMENT_OPTIONS, deliveryWindow, FREE_SHIPPING_FROM, orderTotals, SHIPPING_METHODS,
} from "../features/orders/pricing";
import BookCover from "../components/BookCover";
import { ADDRESS_FIELDS as FIELDS, validateAddress as validate } from "../features/auth/addressFields";
import { money } from "../utils/format";

function Section({ step, title, children }) {
  return (
    <section className="rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 className="mb-4 flex items-center gap-3 font-serif text-xl font-semibold">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-sm text-white">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({ name, value, checked, onChange, title, detail, aside }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-lg p-3 ring-1 transition ${checked ? "bg-brand/5 ring-2 ring-brand" : "ring-slate-200 hover:ring-slate-300"}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="h-4 w-4 accent-brand" />
      <span className="flex-1">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-sm text-slate-500">{detail}</span>}
      </span>
      {aside && <span className="font-semibold">{aside}</span>}
    </label>
  );
}

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const { items, status, error, placing } = useSelector(selectCart);
  const subtotal = useSelector(selectCartTotal);
  const cardPayments = useSelector(selectCardPayments);
  const [searchParams, setSearchParams] = useSearchParams();
  const cancelledOrder = searchParams.get("cancelled_order"); // set by Stripe's "back" link

  const [form, setForm] = useState(() => ({
    name: user.name || "", phone: "", address: "", city: "", postalCode: "", ...user.address,
  }));
  const [errors, setErrors] = useState({});
  const [shippingMethod, setShippingMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [today] = useState(() => new Date().toISOString()); // for delivery date estimates
  const [submitted, setSubmitted] = useState(false); // hides the "cart is empty" screen while we navigate away
  // { orderId, done, error } after coming back from Stripe unpaid
  const [returning, setReturning] = useState(() => (cancelledOrder ? { orderId: cancelledOrder, done: false, error: null } : null));

  useEffect(() => {
    dispatch(clearCartError());
    dispatch(fetchPaymentConfig());
  }, [dispatch]);

  // Back from Stripe without paying: cancel that order and put its books back in the cart.
  useEffect(() => {
    if (!cancelledOrder) return;
    setSearchParams({}, { replace: true });
    dispatch(abandonPayment(cancelledOrder)).unwrap()
      .then(() => setReturning({ orderId: cancelledOrder, done: true, error: null }))
      .catch((error) => setReturning({ orderId: cancelledOrder, done: true, error }))
      .finally(() => dispatch(fetchCart()));
  }, [cancelledOrder, setSearchParams, dispatch]);

  const payment = paymentMethod === "card" && !cardPayments ? "cod" : paymentMethod;

  const { shipping, total } = orderTotals(subtotal, shippingMethod);
  const toFreeShipping = FREE_SHIPPING_FROM - subtotal;

  const change = (e) => {
    const next = { ...form, [e.target.name]: e.target.value };
    setForm(next);
    // Once a field has shown an error, re-check it as the user types.
    if (errors[e.target.name]) setErrors(validate(next));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.getElementById(`checkout-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    const shippingDetails = Object.fromEntries(FIELDS.map((f) => [f.name, form[f.name].trim()]));
    setSubmitted(true);
    try {
      const { order, checkoutUrl } = await dispatch(placeOrder({ shipping: shippingDetails, shippingMethod, paymentMethod: payment })).unwrap();
      // Card: leave the app for Stripe's payment page. It sends the customer back to the success page.
      if (checkoutUrl) window.location.assign(checkoutUrl);
      else navigate(`/orders/${order.id}/success`, { replace: true });
    } catch {
      setSubmitted(false); // error is shown from the store
    }
  };

  if (returning && !returning.done) return <p className="text-slate-500">Payment cancelled. Putting your books back in your cart...</p>;
  if (status === "idle" || (status === "loading" && items.length === 0)) return <p className="text-slate-500">Loading...</p>;
  if (items.length === 0) {
    if (submitted) return <p className="text-slate-500">{payment === "card" ? "Taking you to the secure payment page..." : "Placing your order..."}</p>;
    return (
      <div className="rounded-lg bg-white p-10 text-center shadow-sm ring-1 ring-slate-200">
        <p className="mb-4 text-slate-500">Your cart is empty, so there's nothing to check out.</p>
        <p className="mb-4 text-sm text-slate-500">
          Left the payment page before paying? Open the order in <Link to="/orders" className="font-semibold text-brand hover:underline">My orders</Link> to finish paying.
        </p>
        <Link to="/?all=1" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Find a book</Link>
      </div>
    );
  }


  return (
    <form onSubmit={submit} noValidate>
      <Link to="/cart" className="mb-3 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; Back to cart</Link>
      <h1 className="mb-5 font-serif text-3xl font-bold">Checkout</h1>
      {returning?.done && !returning.error && (
        <p role="status" className="mb-4 rounded bg-amber-100 p-3 text-sm text-amber-800">
          You didn't finish paying, so order #{returning.orderId} was cancelled and nothing was charged. Your books are back in your cart.
        </p>
      )}
      {returning?.error && <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{returning.error}</p>}
      {error && (
        <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">
          {error} <Link to="/cart" className="font-semibold underline">Review your cart</Link>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Section step="1" title="Delivery address">
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.name} className={f.wide ? "sm:col-span-2" : ""}>
                  <label htmlFor={`checkout-${f.name}`} className="mb-1 block text-sm font-semibold">{f.label}</label>
                  <input id={`checkout-${f.name}`} name={f.name} type={f.type || "text"} autoComplete={f.autoComplete}
                    value={form[f.name]} onChange={change}
                    aria-invalid={Boolean(errors[f.name])} aria-describedby={errors[f.name] ? `checkout-${f.name}-error` : undefined}
                    className={`w-full rounded border p-2.5 ${errors[f.name] ? "border-red-400 bg-red-50" : "border-slate-300"}`} />
                  {errors[f.name] && <p id={`checkout-${f.name}-error`} className="mt-1 text-xs text-red-600">{errors[f.name]}</p>}
                </div>
              ))}
            </div>
            {user.address && <p className="mt-3 text-xs text-slate-500">Filled in from your last order.</p>}
          </Section>

          <Section step="2" title="Delivery option">
            <div className="space-y-2">
              {Object.entries(SHIPPING_METHODS).map(([key, m]) => {
                const cost = m.cost(subtotal);
                return (
                  <Choice key={key} name="shippingMethod" value={key} checked={shippingMethod === key}
                    onChange={() => setShippingMethod(key)} title={m.label}
                    detail={`Arrives ${deliveryWindow(today, key)}`} aside={cost === 0 ? "Free" : money(cost)} />
                );
              })}
            </div>
            {shippingMethod === "standard" && toFreeShipping > 0 && (
              <p className="mt-3 text-sm text-slate-600">
                Add <b>{money(toFreeShipping)}</b> more for free standard delivery. <Link to="/?all=1" className="font-semibold text-brand hover:underline">Keep shopping</Link>
              </p>
            )}
          </Section>

          <Section step="3" title="Payment">
            <div className="space-y-2">
              {Object.entries(CHECKOUT_PAYMENT_OPTIONS)
                .filter(([key]) => key !== "card" || cardPayments)
                .map(([key, option]) => (
                  <Choice key={key} name="paymentMethod" value={key} checked={payment === key}
                    onChange={() => setPaymentMethod(key)} title={option.title} detail={option.detail} />
                ))}
            </div>
          </Section>
        </div>

        <aside className="h-fit rounded-lg bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:sticky lg:top-4">
          <h2 className="mb-4 font-serif text-xl font-semibold">Order summary</h2>
          <ul className="mb-4 max-h-72 space-y-3 overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <div className="relative w-12 shrink-0">
                  <BookCover book={item} className="shadow-none!" />
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs font-bold text-white">{item.quantity}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold leading-tight">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.author}</p>
                </div>
                <p className="text-sm font-semibold">{money(Number(item.price) * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 border-t pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-600">Subtotal</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{shipping === 0 ? "Free" : money(shipping)}</dd></div>
            <div className="flex justify-between border-t pt-2 text-lg font-bold"><dt>Total</dt><dd>{money(total)}</dd></div>
          </dl>
          <button disabled={placing}
            className="mt-4 w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
            {placing ? "Placing order..." : payment === "card" ? `Pay ${money(total)} by card` : `Place order · ${money(total)}`}
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            {payment === "card"
              ? "Next you'll pay on Stripe's secure page. Your order is confirmed once the payment goes through."
              : "You pay on delivery. No card details are needed now."}
          </p>
        </aside>
      </div>
    </form>
  );
}
