import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { apiError } from "../../api/axios";
import { logout } from "../auth/authSlice";

// GET /orders → { orders } (yours, newest first)
export const fetchOrders = createAsyncThunk("orders/fetchAll", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/orders")).data.orders;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load orders"));
  }
});

// GET /orders/:id → { order }. Another user's order is a 404, like a missing one.
export const fetchOrderById = createAsyncThunk("orders/fetchOne", async (id, { rejectWithValue, signal }) => {
  try {
    return (await api.get(`/orders/${id}`, { signal })).data.order;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load order"));
  }
});

// POST /orders/:id/cancel → { order }. While "placed" or "pending_payment"; the server puts the books
// back in stock and refunds a card payment.
export const cancelOrder = createAsyncThunk("orders/cancel", async (id, { rejectWithValue }) => {
  try {
    return (await api.post(`/orders/${id}/cancel`)).data.order;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not cancel the order"));
  }
});

// GET /payments/config → { cardPayments }: is "Pay now by card" switched on?
export const fetchPaymentConfig = createAsyncThunk("orders/paymentConfig", async () => (await api.get("/payments/config")).data);

// POST /orders/:id/pay → { url } to go back to Stripe, or { order } if it turned out to be paid already.
// A 409 means the payment window closed: the order is cancelled and its books are back in the cart.
export const resumePayment = createAsyncThunk("orders/resumePayment", async (id, { rejectWithValue }) => {
  try {
    return (await api.post(`/orders/${id}/pay`)).data;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not open the payment page"));
  }
});

// POST /orders/:id/confirm-payment → { order }. Called by the success page after Stripe sends the
// customer back: the server asks Stripe whether the payment went through.
export const confirmPayment = createAsyncThunk("orders/confirmPayment", async (id, { rejectWithValue }) => {
  try {
    return (await api.post(`/orders/${id}/confirm-payment`)).data.order;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not check the payment"));
  }
});

// POST /orders/:id/abandon → { order }. The customer left Stripe without paying: the order is
// cancelled and its books go back into the cart.
export const abandonPayment = createAsyncThunk("orders/abandonPayment", async (id, { rejectWithValue }) => {
  try {
    return (await api.post(`/orders/${id}/abandon`)).data.order;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not cancel the unpaid order"));
  }
});

const initialState = {
  list: { items: [], status: "idle", error: null },
  current: { order: null, status: "idle", error: null },
  cancelling: false,
  cancelError: null,
  cardPayments: false,
};

// Put a fresh copy of an order into the list and the open order page.
const replaceOrder = (state, order) => {
  if (state.current.order?.id === order.id) state.current.order = order;
  const i = state.list.items.findIndex((o) => o.id === order.id);
  if (i !== -1) state.list.items[i] = order;
};

const ordersSlice = createSlice({
  name: "orders",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => { state.list.status = "loading"; state.list.error = null; })
      .addCase(fetchOrders.fulfilled, (state, action) => { state.list = { items: action.payload, status: "succeeded", error: null }; })
      .addCase(fetchOrders.rejected, (state, action) => { state.list.status = "failed"; state.list.error = action.payload; })

      .addCase(fetchOrderById.pending, (state) => { state.current = { order: null, status: "loading", error: null }; state.cancelError = null; })
      .addCase(fetchOrderById.fulfilled, (state, action) => { state.current = { order: action.payload, status: "succeeded", error: null }; })
      .addCase(fetchOrderById.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.current = { order: null, status: "failed", error: action.payload };
      })

      .addCase(cancelOrder.pending, (state) => { state.cancelling = true; state.cancelError = null; })
      .addCase(cancelOrder.fulfilled, (state, action) => { state.cancelling = false; replaceOrder(state, action.payload); })
      .addCase(cancelOrder.rejected, (state, action) => { state.cancelling = false; state.cancelError = action.payload; })

      // Checking again (polling) keeps the order on screen; only a different order shows "Loading".
      .addCase(confirmPayment.pending, (state, action) => {
        if (String(state.current.order?.id) !== String(action.meta.arg)) state.current = { order: null, status: "loading", error: null };
      })
      .addCase(confirmPayment.fulfilled, (state, action) => { state.current = { order: action.payload, status: "succeeded", error: null }; replaceOrder(state, action.payload); })
      .addCase(confirmPayment.rejected, (state, action) => {
        if (action.meta.aborted) return;
        if (!state.current.order) state.current = { order: null, status: "failed", error: action.payload };
      })
      .addCase(resumePayment.fulfilled, (state, action) => { if (action.payload.order) replaceOrder(state, action.payload.order); })
      .addCase(abandonPayment.fulfilled, (state, action) => { replaceOrder(state, action.payload); })
      .addCase(fetchPaymentConfig.fulfilled, (state, action) => { state.cardPayments = Boolean(action.payload.cardPayments); })

      .addCase(logout, (state) => ({ ...initialState, cardPayments: state.cardPayments }));
  },
});

export const selectOrders = (state) => state.orders.list;
export const selectCurrentOrder = (state) => state.orders.current;
export const selectCancelling = (state) => state.orders.cancelling;
export const selectCancelError = (state) => state.orders.cancelError;
export const selectCardPayments = (state) => state.orders.cardPayments;
export default ordersSlice.reducer;
