import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { selectUser } from "../auth/authSlice";
import { addToCart, openCart } from "./cartSlice";

// add(book): logged out → login page; otherwise adds one copy and opens the cart.
// status: "idle" | "adding" | "added"; error: message from the server, if any.
export default function useAddToCart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const add = async (book) => {
    if (!user) return navigate("/login");
    setStatus("adding");
    setError("");
    try {
      await dispatch(addToCart({ bookId: book.id, quantity: 1 })).unwrap();
      setStatus("added");
      dispatch(openCart());
      setTimeout(() => setStatus("idle"), 1500);
    } catch (err) {
      setError(err);
      setStatus("idle");
    }
  };
  return { add, status, error };
}
