import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ar-EG", {
    year: "numeric", month: "short", day: "numeric",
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

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/dashboard")
      .then((res) => { if (active) setData(res.data); })
      .catch(() => { if (active) setError("حدث خطأ أثناء تحميل بياناتك"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  }
  if (error) {
    return <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>;
  }

  const summary = data?.summary || {};
  const groups = data?.groups || [];
  const upcomingExams = data?.upcoming_exams || [];
  const displayName = user?.name ?? `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            مرحباً{displayName ? `، ${displayName}` : ""} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">نظرة عامة على نشاطك</p>
        </div>
        <Link
          to="/student/files"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1"
        >
          📁 ملفاتي ومحاضراتي
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard label="عدد المجموعات" value={summary.groups_count ?? 0} accent="#0EA5E9" icon="👥" />
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-emerald-50 text-emerald-600">✅</div>
            <div className="flex-1">
              <p className="text-sm text-gray-500">إجمالي الحضور</p>
              <p className="text-xl font-bold text-gray-800">
                {summary.attendance_present ?? 0} / {summary.attendance_total ?? 0}
              </p>
            </div>
          </div>
          <AttendanceBar present={summary.attendance_present ?? 0} absent={summary.attendance_absent ?? 0} />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">مجموعاتي</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">لست مسجلاً بأي مجموعة بعد</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {groups.map((g) => (
              <li key={g.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-gray-800 font-medium">{g.name}</p>
                  <p className="text-sm text-gray-500">{g.center?.name || "—"} · {g.education_stage?.name || "—"}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-800 mb-4">الامتحانات القادمة</h2>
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
      </div>
    </div>
  );
}