import { configureStore } from "@reduxjs/toolkit";
import booksReducer from "../features/books/booksSlice";
import authReducer from "../features/auth/authSlice";
import cartReducer from "../features/cart/cartSlice";
import ordersReducer from "../features/orders/ordersSlice";
import adminReducer from "../features/admin/adminSlice";

// No login is kept in localStorage: the server's httpOnly cookie is the session (see features/auth/authSlice.js).
export const store = configureStore({
  reducer: {
    books: booksReducer,
    auth: authReducer,
    cart: cartReducer,
    orders: ordersReducer,
    admin: adminReducer,
  },
});
