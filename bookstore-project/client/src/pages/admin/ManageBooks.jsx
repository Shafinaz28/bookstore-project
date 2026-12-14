import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import api, { apiError } from "../../api/axios";
import { booksChanged } from "../../features/books/booksSlice";
import { money } from "../../utils/format";

export default function ManageBooks() {
  const dispatch = useDispatch();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get("/admin/books");
      setBooks(data.books);
    } catch (err) {
      setError(apiError(err, "Could not load books"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (book) => {
    if (confirmId !== book.id) return setConfirmId(book.id);
    setError("");
    try {
      // The server removes it from carts; past orders keep their own copy of the details.
      await api.delete(`/books/${book.id}`);
      dispatch(booksChanged());
      setConfirmId(null);
      await load();
    } catch (err) {
      setConfirmId(null);
      setError(apiError(err, `Could not delete "${book.title}"`));
    }
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">Books</h1>
        <Link to="/admin/books/new" className="rounded-full bg-brand px-5 py-2 font-semibold text-white hover:bg-brand-dark">
          Add book
        </Link>
      </div>
      {error && <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3">Title</th><th className="p-3">Author</th><th className="p-3">Category</th>
              <th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {books.map((b) => (
              <tr key={b.id} className="border-b last:border-0">
                <td className="p-3 font-semibold">{b.title}</td>
                <td className="p-3">{b.author}</td>
                <td className="p-3">{b.category}</td>
                <td className="p-3">{money(b.price)}</td>
                <td className={`p-3 ${b.stock === 0 ? "font-semibold text-red-600" : ""}`}>{b.stock}</td>
                <td className="space-x-3 p-3 text-right">
                  <Link to={`/admin/books/${b.id}/edit`} className="font-semibold text-brand">Edit</Link>
                  <button onClick={() => remove(b)} className="font-semibold text-red-600">
                    {confirmId === b.id ? "Click again to confirm" : "Delete"}
                  </button>
                </td>
              </tr>
            ))}
            {books.length === 0 && (
              <tr><td colSpan="6" className="p-6 text-center text-slate-500">No books yet. Add your first book.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
