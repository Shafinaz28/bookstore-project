import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";

const empty = { title: "", author: "", description: "", price: "", stock: "", category: "", image_url: "" };

export default function BookForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    const load = async () => {
      try {
        const { data } = await api.get(`/books/${id}`);
        const b = data.book;
        setForm({
          title: b.title, author: b.author, description: b.description || "", price: b.price,
          stock: b.stock, category: b.category || "", image_url: b.image_url || "",
        });
      } catch (err) {
        setError(err.response?.data?.message || `Could not load book: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, editing]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const body = { ...form, price: Number(form.price), stock: Number(form.stock) };
    try {
      if (editing) await api.put(`/books/${id}`, body);
      else await api.post("/books", body);
      navigate("/admin/books");
    } catch (err) {
      setError(err.response?.data?.message || `Could not save: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;

  const input = "w-full rounded border border-slate-300 p-2.5";
  const label = "mb-1 block text-sm font-semibold";

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/admin/books" className="mb-4 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; Manage books</Link>
      <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h1 className="font-serif text-2xl font-bold">{editing ? "Edit book" : "Add a book"}</h1>
        {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

        <div><label className={label}>Title</label><input name="title" value={form.title} onChange={change} className={input} required /></div>
        <div><label className={label}>Author</label><input name="author" value={form.author} onChange={change} className={input} required /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className={label}>Price</label><input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={change} className={input} required /></div>
          <div><label className={label}>Stock</label><input name="stock" type="number" min="0" step="1" value={form.stock} onChange={change} className={input} required /></div>
        </div>
        <div><label className={label}>Category</label><input name="category" value={form.category} onChange={change} className={input} placeholder="Fiction, Technology, Finance..." /></div>
        <div><label className={label}>Cover image link</label><input name="image_url" value={form.image_url} onChange={change} className={input} placeholder="https://..." /></div>
        <div><label className={label}>Description</label><textarea name="description" value={form.description} onChange={change} rows="4" className={input} /></div>

        <button disabled={saving} className="rounded-full bg-brand px-8 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
          {saving ? "Saving..." : editing ? "Save changes" : "Add book"}
        </button>
      </form>
    </div>
  );
}
