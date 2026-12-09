import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || `Login failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="font-serif text-3xl font-bold">Welcome back</h1>
      <p className="text-sm text-slate-500">Log in to see your cart and orders.</p>
      {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      <div>
        <label className="mb-1 block text-sm font-semibold">Email</label>
        <input name="email" type="email" value={form.email} onChange={change} className="w-full rounded border border-slate-300 p-2.5" required />
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold">Password</label>
        <input name="password" type="password" value={form.password} onChange={change} className="w-full rounded border border-slate-300 p-2.5" required />
      </div>
      <button disabled={loading} className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {loading ? "Logging in..." : "Log in"}
      </button>
      <p className="text-center text-sm">New here? <Link to="/register" className="font-semibold text-brand">Create an account</Link></p>
    </form>
  );
}
