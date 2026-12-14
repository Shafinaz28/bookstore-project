import { useEffect, useState } from "react";
import api from "../../api/axios";

// Category names with book counts, fetched once and shared by the header and footer.
let cache = null;
let pending = null;

export default function useCategories() {
  const [categories, setCategories] = useState(cache || []);
  useEffect(() => {
    if (cache) return;
    pending ||= api.get("/books/categories")
      .then((res) => (cache = res.data.categories))
      .catch(() => { pending = null; return []; });
    let alive = true;
    pending.then((list) => alive && setCategories(list));
    return () => { alive = false; };
  }, []);
  return categories;
}
