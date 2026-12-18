import { useEffect } from "react";
import { Link, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout, refreshUser, selectUser } from "./features/auth/authSlice";
import { SESSION_EXPIRED_EVENT } from "./api/axios";
import { fetchCart } from "./features/cart/cartSlice";
import Header from "./components/Header";
import CartDrawer from "./components/CartDrawer";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import GuestRoute from "./components/GuestRoute";
import Home from "./pages/Home";
import BookDetails from "./pages/BookDetails";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import OrderSuccess from "./pages/OrderSuccess";
import Checkout from "./pages/Checkout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import { Blog, BlogPost, Brands, Faq } from "./pages/InfoPages";
import Contact from "./pages/Contact";
import { Compare, Wishlist } from "./pages/SavedLists";
import AdminMessages from "./pages/admin/AdminMessages";
import About from "./pages/About";
import ManageBooks from "./pages/admin/ManageBooks";
import BookForm from "./pages/admin/BookForm";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminOrderDetails from "./pages/admin/AdminOrderDetails";
import AdminCustomers from "./pages/admin/AdminCustomers";

export default function App() {
  const dispatch = useDispatch();
  const userId = useSelector(selectUser)?.id;
  const navigate = useNavigate();
  // These pages lay out their own full-width bands; every other page sits in the centred column.
  const { pathname } = useLocation();
  const checkout = pathname === "/checkout";
  const fullWidth = ["/", "/brands", "/about", "/blog", "/faq", "/contact", "/wishlist", "/compare"].includes(pathname) || pathname.startsWith("/books/");

  // On page load, ask the server who is logged in (the login lives in an httpOnly cookie).
  useEffect(() => {
    dispatch(refreshUser());
  }, [dispatch]);

  // The cookie expired or was revoked (password changed elsewhere): log out and say why.
  useEffect(() => {
    const expired = () => {
      const { pathname, search } = window.location;
      dispatch(logout());
      navigate("/login", { replace: true, state: { expired: true, from: pathname === "/login" ? undefined : { pathname, search } } });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, expired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expired);
  }, [dispatch, navigate]);

  // Load this user's cart after login or a page reload. Logging out clears it in the store.
  useEffect(() => {
    if (userId) dispatch(fetchCart());
  }, [userId, dispatch]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Checkout keeps to the essentials: just the logo, no menus or footer. */}
      {checkout ? (
        <header className="border-b border-slate-200 bg-white py-4 text-center">
          <Link to="/" className="font-serif text-2xl font-semibold uppercase tracking-[0.06em] text-forest">BookStore</Link>
        </header>
      ) : <Header />}
      <CartDrawer />
      <main className={fullWidth || checkout ? "w-full flex-1" : "mx-auto w-full max-w-7xl flex-1 px-4 py-8"}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/books/:id" element={<BookDetails />} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/orders/:id/success" element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="orders/:id" element={<AdminOrderDetails />} />
            <Route path="books" element={<ManageBooks />} />
            <Route path="books/new" element={<BookForm />} />
            <Route path="books/:id/edit" element={<BookForm />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="messages" element={<AdminMessages />} />
          </Route>
          <Route path="/brands" element={<Brands />} />
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!checkout && <Footer />}
    </div>
  );
}
