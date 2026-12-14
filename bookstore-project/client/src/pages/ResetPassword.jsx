import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { resetPassword } from "../features/auth/authSlice";
import PasswordInput from "../components/PasswordInput";

export default function ResetPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const token = useSearchParams()[0].get("token") || "";
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setError(""); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError("Passwords don't match.");
    setLoading(true);
    try {
      const { email } = await dispatch(resetPassword({ token, newPassword: form.password })).unwrap();
      navigate("/login", { replace: true, state: { passwordReset: true, email } });
    } catch (err) {
      setError(err);
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="mx-auto mt-6 max-w-md rounded-lg bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <p className="mb-4 text-slate-600">This page needs the link from your reset email.</p>
        <Link to="/forgot-password" className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark">Request a reset link</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="font-serif text-3xl font-bold">Choose a new password</h1>
      {error && (
        <p role="alert" className="rounded bg-red-100 p-3 text-sm text-red-700">
          {error}{" "}
          {error.includes("expired") && <Link to="/forgot-password" className="font-semibold underline">Request a new link</Link>}
        </p>
      )}
      <div>
        <label htmlFor="reset-password" className="mb-1 block text-sm font-semibold">New password</label>
        <PasswordInput id="reset-password" name="password" autoComplete="new-password" value={form.password} onChange={change} required minLength={8} maxLength={72} />
        <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
      </div>
      <div>
        <label htmlFor="reset-confirm" className="mb-1 block text-sm font-semibold">Confirm new password</label>
        <PasswordInput id="reset-confirm" name="confirm" autoComplete="new-password" value={form.confirm} onChange={change} required />
      </div>
      <button disabled={loading} className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {loading ? "Saving..." : "Set new password"}
      </button>
    </form>
  );
}
