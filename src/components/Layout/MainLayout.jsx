import { Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePermissions } from "../../hooks/usePermissions";
import { useState, useEffect } from "react";

const ROLE_LABELS = {
  teacher:   { label: "معلم",  color: "bg-indigo-100 text-indigo-700" },
  assistant: { label: "مساعد", color: "bg-sky-100 text-sky-700" },
  student:   { label: "طالب",  color: "bg-emerald-100 text-emerald-700" },
  admin:     { label: "مدير",  color: "bg-rose-100 text-rose-700" },
};

const PERM_LABELS = {
  manage_students: "طلاب",
  manage_groups:   "مجموعات",
  mark_attendance: "حضور",
  manage_exams:    "امتحانات",
  manage_invoices: "فواتير",
  view_reports:    "تقارير",
};

// ⚠️ كل مسار هون لازم يبلش بـ /dashboard لأنو App.jsx حاطط كل صفحات التطبيق تحت /dashboard
const NAV_ITEMS = [
  { to: "/dashboard",                    label: "الرئيسية",          icon: "🏠", roles: ["teacher", "assistant", "admin", "student"] },
  { to: "/dashboard/students",           label: "الطلاب",            icon: "🎓", roles: ["teacher", "assistant", "admin"], permission: "manage_students" },
  { to: "/dashboard/groups",             label: "المجموعات",         icon: "👥", roles: ["teacher", "assistant", "admin"], permission: "manage_groups" },
  { to: "/dashboard/attendance",         label: "الحضور",            icon: "✅", roles: ["teacher", "assistant", "admin"], permission: "mark_attendance" },
  { to: "/dashboard/exams",              label: "الامتحانات",        icon: "📝", roles: ["teacher", "assistant", "admin"], permission: "manage_exams" },
  { to: "/dashboard/invoices",           label: "الفواتير",          icon: "🧾", roles: ["teacher", "assistant", "admin"], permission: "manage_invoices" },
  { to: "/dashboard/expenses",           label: "المصروفات",         icon: "💸", roles: ["teacher", "admin"] },
  { to: "/dashboard/materials",          label: "الملفات والمحاضرات", icon: "📁", roles: ["teacher", "assistant", "admin"], permission: "manage_groups" },
  { to: "/dashboard/reports",            label: "التقارير",          icon: "📊", roles: ["teacher", "assistant", "admin"], permission: "view_reports" },
  { to: "/dashboard/print/student-cards", label: "طباعة البطاقات",  icon: "🪪", roles: ["teacher", "assistant", "admin"], permission: "manage_students" },
  { to: "/dashboard/print/certificates",  label: "طباعة الشهادات",  icon: "🎓", roles: ["teacher", "assistant", "admin"], permission: "manage_students" },
  { to: "/dashboard/centers",            label: "المراكز",           icon: "🏫", roles: ["teacher", "admin"] },
  { to: "/dashboard/subscription",       label: "الباقة والاشتراك",  icon: "⭐", roles: ["teacher"] },
  { to: "/dashboard/education-stages",   label: "المراحل التعليمية", icon: "📚", roles: ["teacher", "admin"] },
  { to: "/dashboard/assistants",         label: "المساعدون",         icon: "🤝", roles: ["teacher", "admin"] },
  { to: "/dashboard/admin/overview",     label: "لوحة تحكم الأدمن", icon: "🛠️", roles: ["admin"] },
  { to: "/dashboard/admin/teachers",     label: "إدارة المعلمين",   icon: "🧑‍🏫", roles: ["admin"] },

  /* ─── أقسام الطالب (Student Sections) ─── */
  { to: "/dashboard/student/files",        label: "ملفاتي ومحاضراتي", icon: "📁", roles: ["student"] },
  { to: "/dashboard/student/homeworks",    label: "واجباتي ومهامي",   icon: "✍️", roles: ["student"] },
  { to: "/dashboard/student/exams",        label: "امتحاناتي ودرجاتي", icon: "📝", roles: ["student"] },
  { to: "/dashboard/student/attendance",   label: "حضوري وغيابي",     icon: "📅", roles: ["student"] },
  { to: "/dashboard/student/invoices",     label: "فواتيري",          icon: "🧾", roles: ["student"] },
  { to: "/dashboard/student/certificates", label: "شهاداتي",          icon: "🏅", roles: ["student"] },

  { to: "/dashboard/communication",     label: "التواصل مع الطلاب", icon: "💬", roles: ["teacher", "admin"] },
  { to: "/dashboard/whatsapp-settings", label: "ربط واتساب",        icon: "🔗", roles: ["teacher", "admin"] },
  { to: "/dashboard/homeworks",         label: "الواجبات",          icon: "📝", roles: ["teacher", "admin"] },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { role, isAssistant, can } = usePermissions();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") === "dark");

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const roleInfo = ROLE_LABELS[role] ?? { label: role ?? "مستخدم", color: "bg-gray-100 text-gray-600" };
  const displayName = (user?.name ?? `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim()) || "—";

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (!item.roles.includes(role)) return false;
    if (isAssistant && item.permission) return can(item.permission);
    return true;
  });

  return (
    <div className="flex min-h-screen bg-slate-50" dir="rtl">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-l border-slate-200 flex flex-col shrink-0">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-slate-100">
          <h1 className="text-xl font-bold text-indigo-700">Teacher SaaS</h1>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-0.5 flex-1 p-3 overflow-y-auto">
          {visibleNav.map((item) => {
            const isActive =
              item.to === "/dashboard"
                ? pathname === "/dashboard" || pathname === "/dashboard/"
                : pathname === item.to ||
                  (item.to !== "/dashboard" && pathname.startsWith(item.to));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="border-t border-slate-100 p-4">

          {/* بطاقة المستخدم — الضغط عليها يفتح الملف الشخصي */}
          <Link
            to="/dashboard/profile"
            className={`flex items-center gap-3 rounded-lg px-2 py-2 mb-2 transition-colors hover:bg-slate-50 ${
              pathname === "/dashboard/profile" ? "bg-indigo-50" : ""
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm shrink-0">
              {displayName.charAt(0) || "؟"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800 truncate">{displayName}</p>
              <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full mt-0.5 ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
            <span className="text-slate-300 text-sm">✏️</span>
          </Link>

          {/* صلاحيات المساعد */}
          {isAssistant && Array.isArray(user?.permissions) && user.permissions.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1 px-2">
              {user.permissions.map((p) => (
                <span key={p} className="text-xs bg-sky-50 text-sky-600 px-1.5 py-0.5 rounded">
                  {PERM_LABELS[p] ?? p}
                </span>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="flex-1 text-sm text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-center transition-colors"
            >
              {darkMode ? "☀️ فاتح" : "🌙 داكن"}
            </button>
            <button
              onClick={async () => { await logout(); navigate("/login"); }}
              className="flex-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg text-center transition-colors"
            >
              خروج
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}