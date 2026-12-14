import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectSessionChecked, selectUser } from "../features/auth/authSlice";
import SessionLoading from "./SessionLoading";

export default function ProtectedRoute({ children }) {
  const user = useSelector(selectUser);
  const checked = useSelector(selectSessionChecked);
  const location = useLocation();
  if (!checked) return <SessionLoading />;
  return user ? children : <Navigate to="/login" state={{ from: location }} replace />;
}
