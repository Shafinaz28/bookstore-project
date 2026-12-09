import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", form);
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || `Registration failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const input = "w-full rounded border border-slate-300 p-2.5";

  return (
    <form onSubmit={submit} className="mx-auto mt-6 max-w-md space-y-4 rounded-lg bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <h1 className="font-serif text-3xl font-bold">Create your account</h1>
      <p className="text-sm text-slate-500">It takes a minute, then you can start ordering.</p>
      {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}
      <div>
        <label className="mb-1 block text-sm font-semibold">Name</label>
        <input name="name" value={form.name} onChange={change} className={input} required />
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold">Email</label>
        <input name="email" type="email" value={form.email} onChange={change} className={input} required />
      </div>
      <div>
        <label className="mb-1 block text-sm font-semibold">Password</label>
        <input name="password" type="password" value={form.password} onChange={change} className={input} required minLength={8} />
        <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
      </div>
      <button disabled={loading} className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
        {loading ? "Creating..." : "Create account"}
      </button>
      <p className="text-center text-sm">Already registered? <Link to="/login" className="font-semibold text-brand">Log in</Link></p>
    </form>
  );
}
