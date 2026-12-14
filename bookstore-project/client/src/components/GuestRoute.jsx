import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectSessionChecked, selectUser } from "../features/auth/authSlice";
import SessionLoading from "./SessionLoading";

// For pages only logged-out users should see (login, register).
export default function GuestRoute({ children }) {
  const user = useSelector(selectUser);
  const checked = useSelector(selectSessionChecked);
  const location = useLocation();
  if (!checked) return <SessionLoading />;
  const to = location.state?.from?.pathname
    ? location.state.from.pathname + (location.state.from.search || "")
    : "/";
  return user ? <Navigate to={to} replace /> : children;
}
