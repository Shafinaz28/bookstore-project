import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { apiError } from "../../api/axios";
import { addressSaved, logout } from "../auth/authSlice";

// The server checks stock and works out prices; these thunks just call the REST API.
// Cart items look like { id, book_id, quantity, title, author, category, image_url, price, stock }.

// GET /cart → { items }
export const fetchCart = createAsyncThunk("cart/fetch", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/cart")).data.items;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load your cart"));
  }
});

// POST /cart { bookId, quantity } → { item }. Adding a book already in the cart raises its quantity.
export const addToCart = createAsyncThunk("cart/add", async ({ bookId, quantity = 1 }, { getState, rejectWithValue }) => {
  if (!getState().auth.user) return rejectWithValue("Please log in first.");
  try {
    return (await api.post("/cart", { bookId, quantity })).data.item;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not add to cart"));
  }
});

// PATCH /cart/:id { quantity } → { item }
export const updateCartItem = createAsyncThunk("cart/update", async ({ id, quantity }, { rejectWithValue }) => {
  if (!Number.isInteger(quantity) || quantity < 1) return rejectWithValue("Quantity must be at least 1.");
  try {
    return (await api.patch(`/cart/${id}`, { quantity })).data.item;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not update the cart"));
  }
});

// DELETE /cart/:id
export const removeCartItem = createAsyncThunk("cart/remove", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/cart/${id}`);
    return id;
  } catch (err) {
    if (err.response?.status === 404) return id; // already gone
    return rejectWithValue(apiError(err, "Could not remove the item"));
  }
});

// POST /orders { shipping, shippingMethod, paymentMethod, note? } → { order }
// The server re-checks stock, saves the order, lowers stock, empties the cart and saves the address.
export const placeOrder = createAsyncThunk("cart/placeOrder", async (details, { dispatch, rejectWithValue }) => {
  try {
    // A card order also comes back with checkoutUrl: Stripe's payment page to send the customer to.
    const { order, checkoutUrl } = (await api.post("/orders", details)).data;
    dispatch(addressSaved(details.shipping));
    sessionStorage.removeItem("cart-note");
    return { order, checkoutUrl: checkoutUrl || null };
  } catch (err) {
    return rejectWithValue(apiError(err, "Checkout failed"));
  }
});

const cartSlice = createSlice({
  name: "cart",
  // note: "Order special instructions", kept for this browser tab until the order is placed.
  initialState: { items: [], status: "idle", error: null, busyIds: [], isOpen: false, placing: false, note: sessionStorage.getItem("cart-note") || "" },
  reducers: {
    openCart: (state) => { state.isOpen = true; },
    closeCart: (state) => { state.isOpen = false; },
    clearCartError: (state) => { state.error = null; },
    setCartNote: (state, action) => { state.note = action.payload; },
  },
  extraReducers: (builder) => {
    const busy = (state, id, on) => {
      state.busyIds = on ? [...state.busyIds, id] : state.busyIds.filter((x) => x !== id);
    };
    const upsert = (state, item) => {
      const i = state.items.findIndex((x) => x.id === item.id);
      if (i === -1) state.items.push(item);
      else state.items[i] = item;
    };

    builder
      .addCase(fetchCart.pending, (state) => { state.status = "loading"; })
      .addCase(fetchCart.fulfilled, (state, action) => { state.status = "succeeded"; state.items = action.payload; state.error = null; })
      .addCase(fetchCart.rejected, (state, action) => { state.status = "failed"; state.error = action.payload; })

      .addCase(addToCart.pending, (state) => { state.error = null; })
      .addCase(addToCart.fulfilled, (state, action) => upsert(state, action.payload))

      .addCase(updateCartItem.pending, (state, action) => { state.error = null; busy(state, action.meta.arg.id, true); })
      .addCase(updateCartItem.fulfilled, (state, action) => { busy(state, action.meta.arg.id, false); upsert(state, action.payload); })
      .addCase(updateCartItem.rejected, (state, action) => { busy(state, action.meta.arg.id, false); state.error = action.payload; })

      .addCase(removeCartItem.pending, (state, action) => { state.error = null; busy(state, action.meta.arg, true); })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        busy(state, action.meta.arg, false);
        state.items = state.items.filter((i) => i.id !== action.payload);
      })
      .addCase(removeCartItem.rejected, (state, action) => { busy(state, action.meta.arg, false); state.error = action.payload; })

      .addCase(placeOrder.pending, (state) => { state.placing = true; state.error = null; })
      .addCase(placeOrder.fulfilled, (state) => { state.placing = false; state.items = []; state.note = ""; })
      .addCase(placeOrder.rejected, (state, action) => { state.placing = false; state.error = action.payload; })

      .addCase(logout, () => cartSlice.getInitialState());
  },
});

export const { openCart, closeCart, clearCartError, setCartNote } = cartSlice.actions;

export const selectCart = (state) => state.cart;
export const selectCartCount = (state) => state.cart.items.reduce((s, i) => s + i.quantity, 0);
export const selectCartTotal = (state) => state.cart.items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);
export default cartSlice.reducer;
