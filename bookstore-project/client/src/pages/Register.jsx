import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/register", form);
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto mt-10 max-w-sm space-y-4 rounded bg-white p-6 shadow">
      <h1 className="text-2xl font-bold">Register</h1>
      {error && <p className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      <input name="name" placeholder="Name" value={form.name}
        onChange={handleChange} className="w-full rounded border p-2" required />
      <input name="email" type="email" placeholder="Email" value={form.email}
        onChange={handleChange} className="w-full rounded border p-2" required />
      <input name="password" type="password" placeholder="Password (min 8 characters)" value={form.password}
        onChange={handleChange} className="w-full rounded border p-2" required minLength={8} />
      <button disabled={loading} className="w-full rounded bg-slate-800 p-2 text-white disabled:opacity-50">
        {loading ? "Creating..." : "Create account"}
      </button>
      <p className="text-sm">Have an account? <Link to="/login" className="text-blue-600">Login</Link></p>
    </form>
  );
}
