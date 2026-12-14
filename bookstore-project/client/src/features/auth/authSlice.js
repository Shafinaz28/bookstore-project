import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { apiError } from "../../api/axios";

// The login is an httpOnly cookie that only the server can read. The app learns who is logged in
// from GET /auth/me when it starts (sessionChecked turns true once that answer is in).

// Old versions kept the token in localStorage; remove it so it isn't left lying around.
try {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
} catch { /* no storage available */ }

// POST /auth/login → { user } + cookie  (Passport local strategy on the server)
export const loginUser = createAsyncThunk("auth/login", async ({ email, password }, { rejectWithValue }) => {
  try {
    return (await api.post("/auth/login", { email, password })).data;
  } catch (err) {
    return rejectWithValue(apiError(err, "Login failed"));
  }
});

// POST /auth/register → { user } + cookie  (signing up also logs you in)
export const registerUser = createAsyncThunk("auth/register", async ({ name, email, password }, { rejectWithValue }) => {
  try {
    return (await api.post("/auth/register", { name, email, password })).data;
  } catch (err) {
    return rejectWithValue(apiError(err, "Sign up failed"));
  }
});

// GET /auth/me: who is logged in? null when nobody is (401).
export const refreshUser = createAsyncThunk("auth/me", async (_, { rejectWithValue }) => {
  try {
    return (await api.get("/auth/me")).data.user;
  } catch (err) {
    if (err.response?.status === 401) return null;
    return rejectWithValue(apiError(err, "Could not check your login"));
  }
});

// POST /auth/logout: the server clears the cookie. The store is cleared even if the request fails.
export const logoutUser = createAsyncThunk("auth/logoutRequest", async (_, { dispatch }) => {
  try {
    await api.post("/auth/logout");
  } finally {
    dispatch(logout());
  }
});

// ---- Profile ----
// These don't touch auth.status / auth.error (the login form uses those); pages use .unwrap().

export const updateProfile = createAsyncThunk("auth/updateProfile", async ({ name, email, currentPassword }, { rejectWithValue }) => {
  try {
    return (await api.patch("/users/me", { name, email, ...(currentPassword && { currentPassword }) })).data.user;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not save your details"));
  }
});

// The server logs out other devices and sets a fresh cookie for this one.
export const changePassword = createAsyncThunk("auth/changePassword", async ({ currentPassword, newPassword }, { rejectWithValue }) => {
  try {
    return (await api.patch("/users/me/password", { currentPassword, newPassword })).data;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not change your password"));
  }
});

// Save, or with null remove, the delivery address used at checkout.
export const saveAddress = createAsyncThunk("auth/saveAddress", async (address, { rejectWithValue }) => {
  try {
    const { data } = address ? await api.put("/users/me/address", { address }) : await api.delete("/users/me/address");
    return data.user;
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not save the address"));
  }
});

// ---- Forgot / reset password ----
// The server emails the link. Without email set up, a development server returns it as devResetUrl.
export const requestPasswordReset = createAsyncThunk("auth/requestReset", async (email, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/auth/forgot-password", { email });
    let devLink = null;
    if (data.devResetUrl) {
      const url = new URL(data.devResetUrl);
      devLink = url.pathname + url.search;
    }
    return { devLink };
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not start the reset"));
  }
});

export const resetPassword = createAsyncThunk("auth/resetPassword", async ({ token, newPassword }, { rejectWithValue }) => {
  try {
    return (await api.post("/auth/reset-password", { token, password: newPassword })).data; // { email }
  } catch (err) {
    return rejectWithValue(apiError(err, "Could not reset your password"));
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, sessionChecked: false, status: "idle", error: null },
  reducers: {
    logout: (state) => { state.user = null; state.status = "idle"; state.error = null; },
    clearAuthError: (state) => { state.error = null; },
    addressSaved: (state, action) => { if (state.user) state.user.address = action.payload; },
  },
  extraReducers: (builder) => {
    for (const thunk of [loginUser, registerUser]) {
      builder
        .addCase(thunk.pending, (state) => { state.status = "loading"; state.error = null; })
        .addCase(thunk.fulfilled, (state, action) => {
          state.status = "succeeded";
          state.user = action.payload.user;
        })
        .addCase(thunk.rejected, (state, action) => { state.status = "failed"; state.error = action.payload; });
    }
    for (const thunk of [updateProfile, saveAddress]) {
      builder.addCase(thunk.fulfilled, (state, action) => { if (state.user) state.user = action.payload; });
    }
    builder
      .addCase(refreshUser.fulfilled, (state, action) => { state.user = action.payload; state.sessionChecked = true; })
      // Server unreachable: carry on logged out rather than block the app.
      .addCase(refreshUser.rejected, (state) => { state.sessionChecked = true; });
  },
});

export const { logout, clearAuthError, addressSaved } = authSlice.actions;
export const selectUser = (state) => state.auth.user;
export const selectSessionChecked = (state) => state.auth.sessionChecked;
export const selectAuth = (state) => state.auth;
export default authSlice.reducer;
