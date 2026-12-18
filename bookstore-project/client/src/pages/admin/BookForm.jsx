import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import api, { apiError } from "../../api/axios";
import { booksChanged } from "../../features/books/booksSlice";

const empty = {
  title: "", author: "", description: "", price: "", mrp: "", stock: "", category: "", image_url: "",
  publisher: "", pages: "", language: "", published_year: "",
};

export default function BookForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    const load = async () => {
      try {
        const { data: { book: b } } = await api.get(`/books/${id}`);
        setForm({
          title: b.title, author: b.author, description: b.description || "", price: b.price, mrp: b.mrp ?? "",
          stock: b.stock, category: b.category || "", image_url: b.image_url || "",
          publisher: b.publisher || "", pages: b.pages ?? "", language: b.language || "", published_year: b.published_year ?? "",
        });
      } catch (err) {
        setError(err.response?.status === 404 ? "This book no longer exists." : apiError(err, "Could not load book"));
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
      if (editing) await api.patch(`/books/${id}`, body);
      else await api.post("/books", body);
      dispatch(booksChanged());
      navigate("/admin/books");
    } catch (err) {
      setError(apiError(err, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;

  const input = "w-full rounded border border-slate-300 p-2.5";
  const label = "mb-1 block text-sm font-semibold";

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/admin/books" className="mb-4 inline-block text-sm font-semibold text-slate-500 hover:text-brand">&larr; All books</Link>
      <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h1 className="font-serif text-2xl font-bold">{editing ? "Edit book" : "Add a book"}</h1>
        {error && <p className="rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

        <div><label className={label}>Title</label><input name="title" value={form.title} onChange={change} className={input} required /></div>
        <div><label className={label}>Author</label><input name="author" value={form.author} onChange={change} className={input} required /></div>
        <div className="grid grid-cols-3 gap-4">
          <div><label className={label}>Price</label><input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={change} className={input} required /></div>
          <div><label className={label}>MRP (optional)</label><input name="mrp" type="number" min="0.01" step="0.01" value={form.mrp} onChange={change} className={input} placeholder="Shown crossed out" /></div>
          <div><label className={label}>Stock</label><input name="stock" type="number" min="0" step="1" value={form.stock} onChange={change} className={input} required /></div>
        </div>
        <div><label className={label}>Category</label><input name="category" value={form.category} onChange={change} className={input} placeholder="Fiction, Technology, Finance..." /></div>
        <div><label className={label}>Cover image link</label><input name="image_url" value={form.image_url} onChange={change} className={input} placeholder="https://..." /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className={label}>Publisher</label><input name="publisher" value={form.publisher} onChange={change} className={input} /></div>
          <div><label className={label}>Language</label><input name="language" value={form.language} onChange={change} className={input} placeholder="English" /></div>
          <div><label className={label}>Pages</label><input name="pages" type="number" min="1" step="1" value={form.pages} onChange={change} className={input} /></div>
          <div><label className={label}>First published (year)</label><input name="published_year" type="number" min="0" max="3000" step="1" value={form.published_year} onChange={change} className={input} /></div>
        </div>
        <div><label className={label}>Description</label><textarea name="description" value={form.description} onChange={change} rows="4" className={input} /></div>

        <button disabled={saving} className="rounded-full bg-brand px-8 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-50">
          {saving ? "Saving..." : editing ? "Save changes" : "Add book"}
        </button>
      </form>
    </div>
  );
}
