import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { changePassword, saveAddress, selectUser, updateProfile } from "../features/auth/authSlice";
import { ADDRESS_FIELDS, validateAddress } from "../features/auth/addressFields";
import useLogout from "../features/auth/useLogout";
import { fetchOrders, selectOrders } from "../features/orders/ordersSlice";
import PasswordInput from "../components/PasswordInput";
import { money } from "../utils/format";
import { isSale } from "../features/orders/pricing";

const input = "w-full rounded border border-slate-300 p-2.5";
const label = "mb-1 block text-sm font-semibold";

// Runs a thunk with .unwrap() and keeps saving / success / error state for one form.
function useFormAction() {
  const dispatch = useDispatch();
  const [state, setState] = useState({ saving: false, error: "", success: "" });
  const run = async (thunk, success) => {
    setState({ saving: true, error: "", success: "" });
    try {
      await dispatch(thunk).unwrap();
      setState({ saving: false, error: "", success });
      return true;
    } catch (err) {
      setState({ saving: false, error: typeof err === "string" ? err : err.message, success: "" });
      return false;
    }
  };
  const clear = () => setState((s) => (s.error || s.success ? { ...s, error: "", success: "" } : s));
  return [state, run, clear, setState];
}

function Card({ title, description, children }) {
  return (
    <section className="rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="font-serif text-xl font-semibold">{title}</h2>
      {description && <p className="mb-4 text-sm text-slate-500">{description}</p>}
      {children}
    </section>
  );
}

function Feedback({ state }) {
  if (state.error) return <p role="alert" className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{state.error}</p>;
  if (state.success) return <p role="status" className="mb-4 rounded bg-green-100 p-3 text-sm text-green-800">{state.success}</p>;
  return null;
}

function SaveButton({ saving, children, savingText = "Saving..." }) {
  return (
    <button disabled={saving} className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
      {saving ? savingText : children}
    </button>
  );
}

function DetailsForm({ user }) {
  const [form, setForm] = useState({ name: user.name, email: user.email, currentPassword: "" });
  const [state, run, clear] = useFormAction();
  const emailChanged = form.email.trim().toLowerCase() !== user.email;
  const unchanged = form.name.trim() === user.name && !emailChanged;

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); clear(); };
  const submit = async (e) => {
    e.preventDefault();
    if (await run(updateProfile(form), "Your details are saved.")) setForm((f) => ({ ...f, currentPassword: "" }));
  };

  return (
    <Card title="Personal details">
      <form onSubmit={submit} className="space-y-4">
        <Feedback state={state} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className={label}>Name</label>
            <input id="profile-name" name="name" autoComplete="name" value={form.name} onChange={change} className={input} required minLength={2} maxLength={100} />
          </div>
          <div>
            <label htmlFor="profile-email" className={label}>Email</label>
            <input id="profile-email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} className={input} required />
          </div>
        </div>
        {emailChanged && (
          <div>
            <label htmlFor="profile-current" className={label}>Current password</label>
            <PasswordInput id="profile-current" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={change} required />
            <p className="mt-1 text-xs text-slate-500">Needed to change your email. You'll log in with the new email next time.</p>
          </div>
        )}
        <SaveButton saving={state.saving}>{unchanged ? "Saved" : "Save details"}</SaveButton>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [state, run, clear, setState] = useFormAction();

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); clear(); };
  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return setState({ saving: false, error: "The new passwords don't match.", success: "" });
    if (await run(changePassword(form), "Your password is changed.")) setForm(empty);
  };

  return (
    <Card title="Change password" description="Use at least 8 characters.">
      <form onSubmit={submit} className="space-y-4">
        <Feedback state={state} />
        <div>
          <label htmlFor="pw-current" className={label}>Current password</label>
          <PasswordInput id="pw-current" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={change} required />
          <Link to="/forgot-password" className="mt-1 inline-block text-xs font-semibold text-brand hover:underline">Forgot your password?</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pw-new" className={label}>New password</label>
            <PasswordInput id="pw-new" name="newPassword" autoComplete="new-password" value={form.newPassword} onChange={change} required minLength={8} maxLength={72} />
          </div>
          <div>
            <label htmlFor="pw-confirm" className={label}>Confirm new password</label>
            <PasswordInput id="pw-confirm" name="confirm" autoComplete="new-password" value={form.confirm} onChange={change} required />
          </div>
        </div>
        <SaveButton saving={state.saving}>Change password</SaveButton>
      </form>
    </Card>
  );
}

function AddressForm({ user }) {
  const blank = Object.fromEntries(ADDRESS_FIELDS.map((f) => [f.name, ""]));
  const [form, setForm] = useState({ ...blank, name: user.name, ...user.address });
  const [errors, setErrors] = useState({});
  const [state, run, clear] = useFormAction();

  const change = (e) => {
    const next = { ...form, [e.target.name]: e.target.value };
    setForm(next);
    if (errors[e.target.name]) setErrors(validateAddress(next));
    clear();
  };
  const submit = async (e) => {
    e.preventDefault();
    const found = validateAddress(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    await run(saveAddress(Object.fromEntries(ADDRESS_FIELDS.map((f) => [f.name, form[f.name].trim()]))), "Address saved. It will be filled in at checkout.");
  };
  const remove = async () => {
    if (await run(saveAddress(null), "Saved address removed.")) setForm({ ...blank, name: user.name });
  };

  return (
    <Card title="Delivery address" description="Filled in for you at checkout.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Feedback state={state} />
        <div className="grid gap-4 sm:grid-cols-2">
          {ADDRESS_FIELDS.map((f) => (
            <div key={f.name} className={f.wide ? "sm:col-span-2" : ""}>
              <label htmlFor={`addr-${f.name}`} className={label}>{f.label}</label>
              <input id={`addr-${f.name}`} name={f.name} type={f.type || "text"} autoComplete={f.autoComplete} value={form[f.name]} onChange={change}
                aria-invalid={Boolean(errors[f.name])} className={`${input} ${errors[f.name] ? "border-red-400 bg-red-50" : ""}`} />
              {errors[f.name] && <p className="mt-1 text-xs text-red-600">{errors[f.name]}</p>}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <SaveButton saving={state.saving}>Save address</SaveButton>
          {user.address && (
            <button type="button" onClick={remove} disabled={state.saving} className="text-sm font-semibold text-red-600 disabled:opacity-50">
              Remove saved address
            </button>
          )}
        </div>
      </form>
    </Card>
  );
}

function Summary({ user }) {
  const dispatch = useDispatch();
  const { items: orders, status } = useSelector(selectOrders);
  const logout = useLogout();

  useEffect(() => { dispatch(fetchOrders()); }, [dispatch]);

  const kept = orders.filter(isSale);
  const books = kept.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0), 0);
  const spent = kept.reduce((s, o) => s + Number(o.total), 0);
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const loaded = status === "succeeded";

  return (
    <aside className="h-fit space-y-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:sticky lg:top-4">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-2xl font-bold text-white">{initials}</span>
        <div className="min-w-0">
          <p className="truncate font-serif text-xl font-semibold">{user.name}</p>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
          {user.role === "admin" && <span className="mt-1 inline-block rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand">Admin</span>}
        </div>
      </div>
      {user.createdAt && (
        <p className="text-sm text-slate-500">Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
      )}
      <dl className="grid grid-cols-3 gap-2 border-y py-4 text-center">
        {[["Orders", kept.length], ["Books", books], ["Spent", money(spent)]].map(([k, v]) => (
          <div key={k}>
            <dd className="text-lg font-bold">{loaded ? v : "…"}</dd>
            <dt className="text-xs text-slate-500">{k}</dt>
          </div>
        ))}
      </dl>
      <nav className="space-y-1 text-sm">
        <Link to="/orders" className="block rounded px-2 py-1.5 font-semibold hover:bg-slate-100">My orders &rarr;</Link>
        {user.role === "admin" && <Link to="/admin" className="block rounded px-2 py-1.5 font-semibold hover:bg-slate-100">Admin panel &rarr;</Link>}
      </nav>
      <button onClick={logout} className="w-full rounded-full py-2.5 font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-50">Log out</button>
    </aside>
  );
}

export default function Profile() {
  const user = useSelector(selectUser);
  return (
    <div>
      <h1 className="mb-5 font-serif text-3xl font-bold">My profile</h1>
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Summary user={user} />
        <div className="space-y-6">
          <DetailsForm user={user} />
          <PasswordForm />
          <AddressForm user={user} />
        </div>
      </div>
    </div>
  );
}
