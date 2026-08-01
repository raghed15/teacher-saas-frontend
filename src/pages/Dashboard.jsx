import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import AdminOverview from "./admin/AdminOverview";
import StudentDashboard from "./StudentDashboard"
function formatCurrency(value) {
  const num = Number(value || 0);
  return num.toLocaleString("ar-EG", { maximumFractionDigits: 2 }) + " د.أ";
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatCard({ label, value, accent, icon }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0"
        style={{ backgroundColor: accent + "1A", color: accent }}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-800">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function AttendanceBar({ present, absent }) {
  const total = present + absent;
  const pct = total === 0 ? 0 : Math.round((present / total) * 100);
  return (
    <div className="mt-1">
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>حاضر: {present}</span>
        <span>غائب: {absent}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${pct}%`,
            backgroundColor: pct >= 80 ? "#10B981" : pct >= 50 ? "#F59E0B" : "#EF4444",
          }}
        />
      </div>
      <p className="text-xs text-gray-400 mt-1">نسبة الحضور: {pct}%</p>
    </div>
  );
}

function TeacherDashboard({ user }) {
  const role = user?.role;
  const canSeeFinancials = ["teacher"].includes(role);
  const canSeeGroups = ["teacher", "assistant"].includes(role);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/dashboard")
      .then((res) => { if (active) setData(res.data); })
      .catch(() => { if (active) setError("حدث خطأ أثناء تحميل بيانات لوحة التحكم"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        جاري التحميل...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">
        {error}
      </div>
    );
  }

  const summary = data?.summary || {};
  const recentPayments = data?.recent_payments || [];
  const upcomingExams = data?.upcoming_exams || [];
  const groups = data?.groups || [];
  const netProfitPositive = (summary.month_net_profit ?? 0) >= 0;
  const displayName = user?.name ?? `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            مرحباً{displayName ? `، ${displayName}` : ""} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">نظرة عامة على نشاط المنصة اليوم</p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <Link
            to="/students/new"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1"
          >
            ➕ طالب جديد
          </Link>
          <Link
            to="/attendance"
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1"
          >
            ✅ تسجيل حضور
          </Link>
          {canSeeFinancials && (
            <Link
              to="/invoices/new"
              className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1"
            >
              🧾 فاتورة جديدة
            </Link>
          )}
        </div>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="عدد الطلاب" value={summary.students_count ?? 0} accent="#4F46E5" icon="🎓" />
        <StatCard label="عدد المجموعات" value={summary.groups_count ?? 0} accent="#0EA5E9" icon="👥" />
        <StatCard label="عدد المراكز" value={summary.centers_count ?? 0} accent="#8B5CF6" icon="🏫" />
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-emerald-50 text-emerald-600">
              ✅
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-500">حضور اليوم</p>
              <p className="text-xl font-bold text-gray-800">
                {summary.today_present ?? 0} / {(summary.today_present ?? 0) + (summary.today_absent ?? 0)}
              </p>
            </div>
          </div>
          <AttendanceBar present={summary.today_present ?? 0} absent={summary.today_absent ?? 0} />
        </div>
      </div>

      {/* Financial stats - teacher only */}
      {canSeeFinancials && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="إيرادات هذا الشهر" value={formatCurrency(summary.month_revenue)} accent="#10B981" icon="💰" />
          <StatCard label="مصروفات هذا الشهر" value={formatCurrency(summary.month_expense)} accent="#EF4444" icon="📉" />
          <StatCard
            label="صافي الربح هذا الشهر"
            value={formatCurrency(summary.month_net_profit)}
            accent={netProfitPositive ? "#10B981" : "#EF4444"}
            icon={netProfitPositive ? "📈" : "📉"}
          />
          <div
            className={`rounded-xl shadow-sm border p-5 flex items-center gap-4 ${
              (summary.overdue_invoices_count ?? 0) > 0
                ? "bg-amber-50 border-amber-200"
                : "bg-white border-gray-100"
            }`}
          >
            <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-amber-100 text-amber-600">
              ⚠️
            </div>
            <div>
              <p className="text-sm text-gray-500">فواتير متأخرة</p>
              <p className="text-xl font-bold text-gray-800">{summary.overdue_invoices_count ?? 0}</p>
              {(summary.overdue_invoices_count ?? 0) > 0 && (
                <p className="text-xs text-amber-600 font-medium mt-0.5">
                  {formatCurrency(summary.overdue_amount)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Payments + Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canSeeFinancials && (
          <SectionCard title="آخر الدفعات">
            {recentPayments.length === 0 ? (
              <p className="text-sm text-gray-400 py-6 text-center">لا توجد دفعات مسجلة بعد</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="text-gray-500 border-b border-gray-100">
                      <th className="py-2 font-medium">الطالب</th>
                      <th className="py-2 font-medium">الفاتورة</th>
                      <th className="py-2 font-medium">المبلغ</th>
                      <th className="py-2 font-medium">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPayments.map((p) => (
                      <tr key={p.id} className="border-b border-gray-50 last:border-0">
                        <td className="py-2 text-gray-700">{p.student?.user?.name || "—"}</td>
                        <td className="py-2 text-gray-500">#{p.invoice?.id ?? "—"}</td>
                        <td className="py-2 text-gray-800 font-medium">{formatCurrency(p.amount)}</td>
                        <td className="py-2 text-gray-500">{formatDate(p.payment_date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        )}
        <SectionCard title="الامتحانات القادمة">
          {upcomingExams.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">لا توجد امتحانات قادمة</p>
          ) : (
            <ul className="divide-y divide-gray-50">
              {upcomingExams.map((exam) => (
                <li key={exam.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-gray-800 font-medium">{exam.title || exam.name}</p>
                    <p className="text-sm text-gray-500">{exam.group?.name || "—"}</p>
                  </div>
                  <span className="text-sm text-gray-500 shrink-0">{formatDate(exam.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {/* Groups overview */}
      {canSeeGroups && (
        <SectionCard title="المجموعات">
          {groups.length === 0 ? (
            <p className="text-sm text-gray-400 py-6 text-center">لا توجد مجموعات بعد</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-100">
                    <th className="py-2 font-medium">اسم المجموعة</th>
                    <th className="py-2 font-medium">المركز</th>
                    <th className="py-2 font-medium">المرحلة التعليمية</th>
                    <th className="py-2 font-medium">عدد الطلاب</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g) => (
                    <tr key={g.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-2 text-gray-800 font-medium">{g.name}</td>
                      <td className="py-2 text-gray-600">{g.center?.name || "—"}</td>
                      <td className="py-2 text-gray-600">{g.education_stage?.name || "—"}</td>
                      <td className="py-2 text-gray-600">{g.students_count ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const role = user?.role;

  if (role === "admin") {
    return <AdminOverview />;
  }

  if (role === "student") {
    return <StudentDashboard />;
  }

  return <TeacherDashboard user={user} />;
}