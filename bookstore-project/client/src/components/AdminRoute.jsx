import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectSessionChecked, selectUser } from "../features/auth/authSlice";
import SessionLoading from "./SessionLoading";

export default function AdminRoute({ children }) {
  const user = useSelector(selectUser);
  const checked = useSelector(selectSessionChecked);
  const location = useLocation();
  if (!checked) return <SessionLoading />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return user.role === "admin" ? children : <Navigate to="/" replace />;
}
