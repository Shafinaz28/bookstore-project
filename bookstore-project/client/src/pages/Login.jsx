import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto mt-10 max-w-sm space-y-4 rounded bg-white p-6 shadow">
      <h1 className="text-2xl font-bold">Login</h1>
      {error && <p className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      <input name="email" type="email" placeholder="Email" value={form.email}
        onChange={handleChange} className="w-full rounded border p-2" required />
      <input name="password" type="password" placeholder="Password" value={form.password}
        onChange={handleChange} className="w-full rounded border p-2" required />
      <button disabled={loading} className="w-full rounded bg-slate-800 p-2 text-white disabled:opacity-50">
        {loading ? "Logging in..." : "Login"}
      </button>
      <p className="text-sm">No account? <Link to="/register" className="text-blue-600">Register</Link></p>
    </form>
  );
}
