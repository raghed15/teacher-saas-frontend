// src/api/axios.js
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// ─── للوصول للـ toast من خارج React (داخل axios interceptor) ──────────────────
// هاد callback بيتسجل من ToastProvider عند تحميله
let _showToast = null;
export function registerToastHandler(fn) {
  _showToast = fn;
}

// ─── Request Interceptor ───────────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response Interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const serverMessage = err.response?.data?.message;

    if (status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
      return Promise.reject(err);
    }

    if (status === 403) {
      // عرض Toast بالرسالة اللي رجعت من السيرفر أو رسالة افتراضية
      const message = serverMessage || "ليس لديك صلاحية للقيام بهذه العملية.";
      if (_showToast) {
        _showToast(message, "error");
      }
      return Promise.reject(err);
    }

    return Promise.reject(err);
  }
);

export default api;