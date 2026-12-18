import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearCartError, fetchCart, placeOrder, selectCart, selectCartTotal } from "../features/cart/cartSlice";
import CartNote from "../components/CartNote";
import { abandonPayment, fetchPaymentConfig, selectCardPayments } from "../features/orders/ordersSlice";
import { selectUser } from "../features/auth/authSlice";
import {
  CHECKOUT_PAYMENT_OPTIONS, deliveryWindow, FREE_SHIPPING_FROM, orderTotals, SHIPPING_METHODS,
} from "../features/orders/pricing";
import BookCover from "../components/BookCover";
import { ADDRESS_FIELDS as FIELDS, validateAddress as validate } from "../features/auth/addressFields";
import { discountPercent, money } from "../utils/format";

function Section({ title, aside, children }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

// One option in a joined list of radio rows (shipping and payment).
function Choice({ name, value, checked, onChange, title, detail, aside }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 border px-4 py-3.5 text-sm transition first:rounded-t-md last:rounded-b-md ${checked ? "relative z-10 border-brand bg-brand/5" : "border-slate-300 bg-white hover:bg-slate-50"} -mt-px first:mt-0`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="h-4 w-4 accent-brand" />
      <span className="flex-1">
        <span className="block">{title}</span>
        {detail && <span className="block text-xs text-slate-500">{detail}</span>}
      </span>
      {aside && <span className="font-semibold">{aside}</span>}
    </label>
  );
}

const fieldClass = (bad) =>
  `w-full rounded-md border bg-white px-3.5 pb-2 pt-5 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand ${bad ? "border-red-400" : "border-slate-300"}`;

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const { items, status, error, placing, note } = useSelector(selectCart);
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
      const { order, checkoutUrl } = await dispatch(placeOrder({ shipping: shippingDetails, shippingMethod, paymentMethod: payment, note: note.trim() })).unwrap();
      // Card: leave the app for Stripe's payment page. It sends the customer back to the success page.
      if (checkoutUrl) window.location.assign(checkoutUrl);
      else navigate(`/orders/${order.id}/success`, { replace: true });
    } catch {
      setSubmitted(false); // error is shown from the store
    }
  };

  if (returning && !returning.done) return <p className="p-10 text-center text-slate-500">Payment cancelled. Putting your books back in your cart...</p>;
  if (status === "idle" || (status === "loading" && items.length === 0)) return <p className="p-10 text-center text-slate-500">Loading...</p>;
  if (items.length === 0) {
    if (submitted) return <p className="p-10 text-center text-slate-500">{payment === "card" ? "Taking you to the secure payment page..." : "Placing your order..."}</p>;
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <p className="mb-4 text-slate-500">Your cart is empty, so there's nothing to check out.</p>
        <p className="mb-4 text-sm text-slate-500">
          Left the payment page before paying? Open the order in <Link to="/orders" className="font-semibold text-brand hover:underline">My orders</Link> to finish paying.
        </p>
        <Link to="/?all=1" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Find a book</Link>
      </div>
    );
  }


  const savings = items.reduce((sum, i) => sum + (discountPercent(i) > 0 ? (i.mrp - i.price) * i.quantity : 0), 0);

  return (
    <form onSubmit={submit} noValidate className="grid min-h-[calc(100vh-4.5rem)] lg:grid-cols-[1.15fr_1fr]">
      {/* Left: contact, delivery, shipping, payment */}
      <div className="px-4 py-10 lg:flex lg:justify-end lg:pr-14">
        <div className="w-full max-w-xl space-y-9">
          {returning?.done && !returning.error && (
            <p role="status" className="rounded-md bg-amber-100 p-3 text-sm text-amber-800">
              You didn't finish paying, so order #{returning.orderId} was cancelled and nothing was charged. Your books are back in your cart.
            </p>
          )}
          {returning?.error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-700">{returning.error}</p>}
          {error && (
            <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-700">
              {error} <Link to="/cart" className="font-semibold underline">Review your cart</Link>
            </p>
          )}

          <Section title="Contact" aside={<Link to="/cart" className="text-sm text-brand underline">Back to cart</Link>}>
            <p className="rounded-md border border-slate-300 bg-white px-3.5 py-3 text-sm">
              <span className="text-slate-500">Signed in as</span> {user.email}
            </p>
          </Section>

          <Section title="Delivery">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative sm:col-span-2">
                <span className="pointer-events-none absolute left-3.5 top-1.5 text-[11px] text-slate-500">Country/Region</span>
                <p className={`${fieldClass(false)} text-slate-700`}>India</p>
              </div>
              {FIELDS.map((f) => (
                <div key={f.name} className={`relative ${f.wide ? "sm:col-span-2" : ""}`}>
                  <label htmlFor={`checkout-${f.name}`} className="pointer-events-none absolute left-3.5 top-1.5 text-[11px] text-slate-500">{f.label}</label>
                  <input id={`checkout-${f.name}`} name={f.name} type={f.type || "text"} autoComplete={f.autoComplete}
                    value={form[f.name]} onChange={change}
                    aria-invalid={Boolean(errors[f.name])} aria-describedby={errors[f.name] ? `checkout-${f.name}-error` : undefined}
                    className={fieldClass(errors[f.name])} />
                  {errors[f.name] && <p id={`checkout-${f.name}-error`} className="mt-1 text-xs text-red-600">{errors[f.name]}</p>}
                </div>
              ))}
            </div>
            {user.address && <p className="mt-2 text-xs text-slate-500">Filled in from your last order.</p>}
            <div className="mt-3"><CartNote /></div>
          </Section>

          <Section title="Shipping method">
            <div>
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
              <p className="mt-2 text-xs text-slate-600">
                Add <b>{money(toFreeShipping)}</b> more for free standard delivery. <Link to="/?all=1" className="font-semibold text-brand hover:underline">Keep shopping</Link>
              </p>
            )}
          </Section>

          <Section title="Payment">
            <p className="-mt-1 mb-3 text-xs text-slate-500">All transactions are secure and encrypted.</p>
            <div>
              {Object.entries(CHECKOUT_PAYMENT_OPTIONS)
                .filter(([key]) => key !== "card" || cardPayments)
                .map(([key, option]) => (
                  <Choice key={key} name="paymentMethod" value={key} checked={payment === key}
                    onChange={() => setPaymentMethod(key)} title={option.title} detail={option.detail} />
                ))}
            </div>
          </Section>

          <div>
            <button disabled={placing} className="w-full rounded-md bg-brand py-4 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
              {placing ? "Placing order..." : payment === "card" ? "Pay now" : "Complete order"}
            </button>
            <p className="mt-2 text-center text-xs text-slate-500">
              {payment === "card"
                ? "Next you'll pay on Stripe's secure page. Your order is confirmed once the payment goes through."
                : "You pay on delivery. No card details are needed now."}
            </p>
          </div>
        </div>
      </div>

      {/* Right: order summary on grey */}
      <aside className="order-first border-b border-slate-200 bg-slate-100 px-4 py-10 lg:order-none lg:border-b-0 lg:border-l lg:pl-14">
        <div className="w-full max-w-md space-y-5 lg:sticky lg:top-8">
          <ul className="space-y-4">
            {items.map((item) => {
              const off = discountPercent(item);
              const extra = [item.language, item.published_year].filter(Boolean).join(" / ");
              return (
                <li key={item.id} className="flex items-center gap-4">
                  <div className="relative w-14 shrink-0 rounded-md border border-slate-300 bg-white p-1">
                    <BookCover book={item} className="aspect-2/3! rounded-sm! shadow-none!" />
                    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs font-bold text-white">{item.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.author}{extra && ` · ${extra}`}</p>
                    {off > 0 && <p className="text-xs text-slate-500">{off}% off (−{money((item.mrp - item.price) * item.quantity)})</p>}
                  </div>
                  <div className="text-right text-sm">
                    {off > 0 && <s className="block text-xs text-slate-400">{money(item.mrp * item.quantity)}</s>}
                    {money(Number(item.price) * item.quantity)}
                  </div>
                </li>
              );
            })}
          </ul>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{shipping === 0 ? "Free" : money(shipping)}</dd></div>
            <div className="flex items-baseline justify-between pt-3 text-lg font-semibold">
              <dt>Total</dt><dd><span className="mr-1.5 text-xs font-normal text-slate-500">INR</span>{money(total)}</dd>
            </div>
            {savings > 0 && <p className="text-sm font-semibold">Total savings {money(savings)}</p>}
          </dl>
        </div>
      </aside>
    </form>
  );
}
