import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllBooks, selectAllBooks } from "../books/booksSlice";

// Wishlist and compare list: book ids kept in this browser (localStorage), so they work without logging in.
// Every component using the same list stays in step through a window event.
export const WISHLIST = { key: "wishlist", max: 100 };
export const COMPARE = { key: "compare", max: 4 };

const read = (key) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const write = (key, ids) => {
  localStorage.setItem(key, JSON.stringify(ids));
  window.dispatchEvent(new CustomEvent("saved-list", { detail: key }));
};

export function useSavedList({ key, max }) {
  const [ids, setIds] = useState(() => read(key));
  useEffect(() => {
    const sync = (e) => (!e.detail || e.detail === key || e.key === key) && setIds(read(key));
    window.addEventListener("saved-list", sync);
    window.addEventListener("storage", sync); // other tabs
    return () => {
      window.removeEventListener("saved-list", sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  const has = (id) => ids.includes(id);
  // Adding past the limit drops the oldest, so "compare" always holds the latest picks.
  const toggle = (id) => write(key, has(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-max));
  const remove = (id) => write(key, ids.filter((x) => x !== id));
  const clear = () => write(key, []);
  return { ids, has, toggle, remove, clear, max };
}

// The saved ids as book objects (books that no longer exist are skipped).
export function useSavedBooks(list) {
  const dispatch = useDispatch();
  const all = useSelector(selectAllBooks);
  useEffect(() => {
    if (all.status === "idle") dispatch(fetchAllBooks());
  }, [all.status, dispatch]);
  const books = useMemo(() => list.ids.map((id) => all.items.find((b) => b.id === id)).filter(Boolean), [list.ids, all.items]);
  return { books, status: all.status };
}
