import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { apiError } from "../../api/axios";
import { logout } from "../auth/authSlice";

// All of these need an admin token; the server checks the role (403 otherwise).

// Everything the admin pages need: all orders (newest first, with customer), users and books.
export const fetchAdminData = createAsyncThunk("admin/fetchAll", async (_, { rejectWithValue }) => {
  try {
    const [orders, users, books] = await Promise.all([api.get("/admin/orders"), api.get("/admin/users"), api.get("/admin/books")]);
    return { orders: orders.data.orders, customers: users.data.users, books: books.data.books };
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load admin data"));
  }
});

export const fetchAdminOrder = createAsyncThunk("admin/fetchOrder", async (id, { rejectWithValue, signal }) => {
  try {
    return (await api.get(`/admin/orders/${id}`, { signal })).data.order;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not load order"));
  }
});

// placed → shipped → delivered, or placed → cancelled (the server restores stock).
export const updateOrderStatus = createAsyncThunk("admin/updateStatus", async ({ id, status }, { rejectWithValue }) => {
  try {
    return (await api.patch(`/admin/orders/${id}/status`, { status })).data.order;
  } catch (err) {
    return rejectWithValue(apiError(err, `Could not update order #${id}`));
  }
});

export const updateUserRole = createAsyncThunk("admin/updateRole", async ({ id, role }, { rejectWithValue }) => {
  try {
    return (await api.patch(`/admin/users/${id}/role`, { role })).data.user;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not change the role"));
  }
});

const initialState = {
  orders: [],
  customers: [],
  books: [],
  status: "idle",
  error: null,
  current: { order: null, status: "idle", error: null },
  busyIds: [], // orders being updated
  actionError: null,
};

const adminSlice = createSlice({
  name: "admin",
  initialState,
  reducers: {
    clearAdminError: (state) => { state.actionError = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminData.pending, (state) => { state.status = "loading"; state.error = null; })
      .addCase(fetchAdminData.fulfilled, (state, action) => { Object.assign(state, action.payload); state.status = "succeeded"; })
      .addCase(fetchAdminData.rejected, (state, action) => { state.status = "failed"; state.error = action.payload; })

      .addCase(fetchAdminOrder.pending, (state) => { state.current = { order: null, status: "loading", error: null }; state.actionError = null; })
      .addCase(fetchAdminOrder.fulfilled, (state, action) => { state.current = { order: action.payload, status: "succeeded", error: null }; })
      .addCase(fetchAdminOrder.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.current = { order: null, status: "failed", error: action.payload };
      })

      .addCase(updateOrderStatus.pending, (state, action) => { state.busyIds.push(action.meta.arg.id); state.actionError = null; })
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        state.busyIds = state.busyIds.filter((x) => x !== action.meta.arg.id);
        const i = state.orders.findIndex((o) => o.id === updated.id);
        if (i !== -1) state.orders[i] = { ...state.orders[i], ...updated };
        if (state.current.order?.id === updated.id) state.current.order = { ...state.current.order, ...updated };
      })
      .addCase(updateOrderStatus.rejected, (state, action) => {
        state.busyIds = state.busyIds.filter((x) => x !== action.meta.arg.id);
        state.actionError = action.payload;
      })

      .addCase(updateUserRole.pending, (state) => { state.actionError = null; })
      .addCase(updateUserRole.fulfilled, (state, action) => {
        const i = state.customers.findIndex((c) => c.id === action.payload.id);
        if (i !== -1) state.customers[i] = action.payload;
      })
      .addCase(updateUserRole.rejected, (state, action) => { state.actionError = action.payload; })

      .addCase(logout, () => initialState);
  },
});

export const { clearAdminError } = adminSlice.actions;
export const selectAdmin = (state) => state.admin;
export const selectAdminOrder = (state) => state.admin.current;
export default adminSlice.reducer;
