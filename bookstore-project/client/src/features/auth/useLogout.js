import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "./authSlice";

// Asks the server to clear the login cookie (the cart and orders clear with it),
// then shows the login page with a "logged out" note.
export default function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return useCallback(async () => {
    await dispatch(logoutUser());
    navigate("/login", { replace: true, state: { loggedOut: true } });
  }, [dispatch, navigate]);
}
