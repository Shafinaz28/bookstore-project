import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearAuthError, registerUser, selectAuth } from "../features/auth/authSlice";
import PasswordInput from "../components/PasswordInput";

export default function Register() {
  const dispatch = useDispatch();
  const { status, error } = useSelector(selectAuth);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTo = from?.pathname ? from.pathname + (from.search || "") : "/";

  const [form, setForm] = useState({ name: "", email: location.state?.email || "", password: "", confirm: "" });
  const [mismatch, setMismatch] = useState(false);
  const loading = status === "loading";

  useEffect(() => { dispatch(clearAuthError()); }, [dispatch]);

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (e.target.name === "confirm" || e.target.name === "password") setMismatch(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setMismatch(true);
    try {
      // Signing up also logs you in.
      await dispatch(registerUser({ name: form.name, email: form.email, password: form.password })).unwrap();
      navigate(redirectTo, { replace: true });
    } catch {
      /* the error is in the store and shown below */
    }
  };

  const input = "w-full rounded border border-slate-300 p-2.5";

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="font-serif text-3xl font-bold">Create your account</h1>
      <p className="text-sm text-slate-500">It takes a minute, then you can start ordering.</p>
      {error && (
        <p role="alert" className="rounded bg-red-100 p-3 text-sm text-red-700">
          {error}{" "}
          {error.includes("already exists") && (
            <Link to="/login" state={{ email: form.email, ...(from && { from }) }} className="font-semibold underline">Log in</Link>
          )}
        </p>
      )}
      <div>
        <label htmlFor="reg-name" className="mb-1 block text-sm font-semibold">Name</label>
        <input id="reg-name" name="name" autoComplete="name" value={form.name} onChange={change} className={input} required minLength={2} maxLength={100} />
      </div>
      <div>
        <label htmlFor="reg-email" className="mb-1 block text-sm font-semibold">Email</label>
        <input id="reg-email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} className={input} required />
      </div>
      <div>
        <label htmlFor="reg-password" className="mb-1 block text-sm font-semibold">Password</label>
        <PasswordInput id="reg-password" name="password" autoComplete="new-password" value={form.password} onChange={change}
          required minLength={8} maxLength={72} aria-describedby="reg-password-hint" />
        <p id="reg-password-hint" className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
      </div>
      <div>
        <label htmlFor="reg-confirm" className="mb-1 block text-sm font-semibold">Confirm password</label>
        <PasswordInput id="reg-confirm" name="confirm" autoComplete="new-password" value={form.confirm} onChange={change}
          required aria-invalid={mismatch} aria-describedby={mismatch ? "reg-confirm-error" : undefined} />
        {mismatch && <p id="reg-confirm-error" className="mt-1 text-xs text-red-600">Passwords don't match.</p>}
      </div>
      <button disabled={loading} className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {loading ? "Creating..." : "Create account"}
      </button>
      <p className="text-center text-sm">
        Already registered?{" "}
        <Link to="/login" state={from ? { from } : undefined} className="font-semibold text-brand">Log in</Link>
      </p>
    </form>
  );
}
