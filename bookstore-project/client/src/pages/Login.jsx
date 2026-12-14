import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearAuthError, loginUser, selectAuth } from "../features/auth/authSlice";
import PasswordInput from "../components/PasswordInput";

export default function Login() {
  const dispatch = useDispatch();
  const { status, error } = useSelector(selectAuth);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTo = from?.pathname ? from.pathname + (from.search || "") : "/";

  const [form, setForm] = useState({ email: location.state?.email || "", password: "" });
  const loading = status === "loading";

  // Don't show an error left over from another visit to this page.
  useEffect(() => { dispatch(clearAuthError()); }, [dispatch]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await dispatch(loginUser(form)).unwrap();
      navigate(redirectTo, { replace: true });
    } catch {
      /* the error is in the store and shown below */
    }
  };

  const input = "w-full rounded border border-slate-300 p-2.5";

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="font-serif text-3xl font-bold">Welcome back</h1>
      <p className="text-sm text-slate-500">Log in to see your cart and orders.</p>
      {!error && location.state?.loggedOut && (
        <p role="status" className="rounded bg-slate-100 p-3 text-sm text-slate-700">You're logged out. See you soon!</p>
      )}
      {!error && location.state?.expired && (
        <p role="status" className="rounded bg-amber-100 p-3 text-sm text-amber-800">Your session has ended. Please log in again.</p>
      )}
      {!error && location.state?.passwordReset && (
        <p role="status" className="rounded bg-green-100 p-3 text-sm text-green-800">Your password is reset. Log in with your new password.</p>
      )}
      {error && <p role="alert" className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      <div>
        <label htmlFor="login-email" className="mb-1 block text-sm font-semibold">Email</label>
        <input id="login-email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} className={input} required />
      </div>
      <div>
        <div className="mb-1 flex items-baseline justify-between">
          <label htmlFor="login-password" className="text-sm font-semibold">Password</label>
          <Link to="/forgot-password" className="text-xs font-semibold text-brand hover:underline">Forgot password?</Link>
        </div>
        <PasswordInput id="login-password" name="password" autoComplete="current-password" value={form.password} onChange={change} required />
      </div>
      <button disabled={loading} className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {loading ? "Logging in..." : "Log in"}
      </button>
      <p className="text-center text-sm">
        New here?{" "}
        <Link to="/register" state={from ? { from } : undefined} className="font-semibold text-brand">
          Create an account
        </Link>
      </p>
    </form>
  );
}
