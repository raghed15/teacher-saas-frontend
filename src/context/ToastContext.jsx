// src/context/ToastContext.jsx
// النسخة النهائية - تسجل نفسها تلقائياً بالـ axios interceptor
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { registerToastHandler } from "../api/axios";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "error") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  // ربط الـ toast مع الـ axios interceptor مرة وحدة عند التحميل
  useEffect(() => {
    registerToastHandler(addToast);
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}

      {/* حاوية الـ Toasts */}
      <div
        dir="rtl"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-sm px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium
              ${toast.type === "error" ? "bg-red-600" : ""}
              ${toast.type === "warning" ? "bg-yellow-500 text-gray-900" : ""}
              ${toast.type === "success" ? "bg-green-600" : ""}
              ${toast.type === "info" ? "bg-blue-600" : ""}
            `}
          >
            <span className="text-lg">
              {toast.type === "error" && "🔒"}
              {toast.type === "warning" && "⚠️"}
              {toast.type === "success" && "✅"}
              {toast.type === "info" && "ℹ️"}
            </span>
            <span className="flex-1">{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="opacity-70 hover:opacity-100 text-lg leading-none"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
}