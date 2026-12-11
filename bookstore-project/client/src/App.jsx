import { Routes, Route, Link } from "react-router-dom";
import Header from "./components/Header";
import CartDrawer from "./components/CartDrawer";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import Home from "./pages/Home";
import BookDetails from "./pages/BookDetails";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import ManageBooks from "./pages/admin/ManageBooks";
import BookForm from "./pages/admin/BookForm";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <CartDrawer />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/books/:id" element={<BookDetails />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
          <Route path="/admin/books" element={<AdminRoute><ManageBooks /></AdminRoute>} />
          <Route path="/admin/books/new" element={<AdminRoute><BookForm /></AdminRoute>} />
          <Route path="/admin/books/:id/edit" element={<AdminRoute><BookForm /></AdminRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xl font-bold"><span className="text-brand">Book</span>Store</p>
            <p className="mt-2 text-slate-500">Read more, spend less.</p>
          </div>
          <div>
            <p className="mb-2 font-semibold">Shop</p>
            <ul className="space-y-1 text-slate-600">
              <li><Link to="/?all=1" className="hover:text-brand">All books</Link></li>
              <li><Link to="/cart" className="hover:text-brand">Cart</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-2 font-semibold">Account</p>
            <ul className="space-y-1 text-slate-600">
              <li><Link to="/login" className="hover:text-brand">Log in</Link></li>
              <li><Link to="/register" className="hover:text-brand">Sign up</Link></li>
              <li><Link to="/orders" className="hover:text-brand">My orders</Link></li>
            </ul>
          </div>
        </div>
        <p className="border-t py-4 text-center text-xs text-slate-500">&copy; {new Date().getFullYear()} BookStore</p>
      </footer>
    </div>
  );
}
