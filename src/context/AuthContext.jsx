import { createContext, useState, useContext, useEffect } from "react";
import api from "../api/axios";

export const AuthContext = createContext(null);

function buildUserData(data, fallbackRole = null) {
  const role = data.role ?? fallbackRole;
  const profile = data.profile ?? data.teacher ?? null;
  // للمساعد: اسحب الصلاحيات من الـ profile
  const permissions = role === "assistant" ? (profile?.permissions ?? []) : null;
  return {
    ...data.user,
    role,
    profile,
    permissions, // null = كل الصلاحيات (معلم/أدمن) | [] = لا صلاحيات | [...] = صلاحيات محددة
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // authReady: هل انتهى التحقق من الـ token؟ لمنع الـ flash/redirect قبل الجاهزية
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      // لا يوجد token → مباشرة جاهز (سيتم توجيهه لصفحة تسجيل الدخول)
      setAuthReady(true);
      return;
    }

    // يوجد token → إذا يوجد user مخزن اقبله مباشرة وأرسل طلب تجديد في الخلفية
    const saved = localStorage.getItem("user");
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem("user");
      }
      setAuthReady(true);

      // تجديد بيانات المستخدم في الخلفية لضمان التزامن
      api.get("/me")
        .then(({ data }) => {
          const userData = buildUserData(data);
          localStorage.setItem("user", JSON.stringify(userData));
          setUser(userData);
        })
        .catch(() => {
          // Token منتهي أو خاطئ → تسجيل خروج
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
        });
    } else {
      // يوجد token لكن لا توجد بيانات مستخدم → جلبها الآن
      api.get("/me")
        .then(({ data }) => {
          const userData = buildUserData(data);
          localStorage.setItem("user", JSON.stringify(userData));
          setUser(userData);
        })
        .catch(() => {
          localStorage.removeItem("token");
          setUser(null);
        })
        .finally(() => setAuthReady(true));
    }
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/login", { email, password });
    localStorage.setItem("token", data.access_token);
    const userData = buildUserData(data);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const register = async ({ name, email, phone, password, password_confirmation, subject }) => {
    const { data } = await api.post("/register/teacher", {
      name, email, phone, password, password_confirmation, subject,
    });
    localStorage.setItem("token", data.access_token);
    const userData = buildUserData(data, "teacher");
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    await api.post("/logout").catch(() => {});
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const { data } = await api.get("/me");
      const userData = buildUserData(data);
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch {
      return null;
    }
  };

  return (
    <AuthContext.Provider value={{ user, authReady, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}