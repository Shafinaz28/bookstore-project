import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "./AuthContext";

const CartContext = createContext();
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setIsOpen(false);
      return;
    }
    try {
      const { data } = await api.get("/cart");
      setItems(data.cart);
    } catch {
      /* the page that needs the cart shows its own error */
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const openCart = () => setIsOpen(true);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addToCart = async (bookId, quantity = 1) => {
    await api.post("/cart", { book_id: bookId, quantity });
    await refresh();
  };
  const updateItem = async (item, quantity) => {
    if (quantity < 1) return;
    await api.put(`/cart/${item.id}`, { quantity });
    await refresh();
  };
  const removeItem = async (item) => {
    await api.delete(`/cart/${item.id}`);
    await refresh();
  };

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, count, total, refresh, addToCart, updateItem, removeItem, isOpen, openCart, closeCart }}>
      {children}
    </CartContext.Provider>
  );
}
