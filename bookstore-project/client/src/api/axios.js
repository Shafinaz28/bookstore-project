import axios from "axios";

// The Express API. Dev: .env.development (http://localhost:5000/api). Production: .env.
// The login lives in an httpOnly cookie set by the server: this code never sees the token.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true, // send the auth cookie
  headers: { "X-Requested-With": "XMLHttpRequest" }, // the server requires it on changes (CSRF protection)
});

export const SESSION_EXPIRED_EVENT = "auth:expired";

// A 401 on a normal request means the session ended (expired, or the password was changed elsewhere).
// App.jsx listens for this event, logs out and shows the login page.
// Login / register / reset answer 401 for wrong details, and /auth/me is the "am I logged in?" check, so those are left alone.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || "";
    const isAuthCall = /^\/auth\/(login|register|forgot-password|reset-password|me|logout)/.test(url);
    if (err.response?.status === 401 && !isAuthCall) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    return Promise.reject(err);
  }
);

// The server's error message, or a fallback with the network error.
export const apiError = (err, fallback) =>
  err.response?.data?.message || `${fallback}: ${err.response ? `error ${err.response.status}` : err.message}`;

export default api;
