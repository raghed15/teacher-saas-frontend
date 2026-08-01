import { useState, useEffect } from "react";
import axios from "axios";

const STAT_CARDS = [
  { key: "teachers_count", label: "إجمالي المعلمين", icon: "👨‍🏫", color: "bg-indigo-50 text-indigo-700" },
  { key: "active_teachers_count", label: "معلمون نشطون", icon: "✅", color: "bg-emerald-50 text-emerald-700" },
  { key: "inactive_teachers_count", label: "معلمون موقوفون", icon: "⛔", color: "bg-rose-50 text-rose-700" },
  { key: "students_count", label: "إجمالي الطلاب", icon: "🎓", color: "bg-sky-50 text-sky-700" },
  { key: "centers_count", label: "المراكز", icon: "🏫", color: "bg-amber-50 text-amber-700" },
  { key: "groups_count", label: "المجموعات", icon: "👥", color: "bg-purple-50 text-purple-700" },
];

function formatCurrency(value) {
  const num = Number(value ?? 0);
  return num.toLocaleString("ar-EG", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + " د.أ";
}

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    axios
      .get("/api/admin/overview")
      .then((res) => setData(res.data))
      .catch(() => setError("حدث خطأ أثناء تحميل نظرة عامة على المنصة"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">لوحة تحكم الأدمن</h1>
        <p className="text-slate-500 mt-1">نظرة عامة على نشاط المنصة وأرقامها الرئيسية</p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center h-48 text-slate-400">
          جاري التحميل...
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 mb-6">
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <>
          {/* Stat cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {STAT_CARDS.map((card) => (
              <div
                key={card.key}
                className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between"
              >
                <div>
                  <p className="text-slate-500 text-sm mb-1">{card.label}</p>
                  <p className="text-2xl font-bold text-slate-800">
                    {data[card.key] ?? 0}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-lg flex items-center justify-center text-xl ${card.color}`}>
                  {card.icon}
                </div>
              </div>
            ))}
          </div>

          {/* Financial summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-bold text-slate-800 mb-4">الملخص المالي للمنصة</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-lg bg-emerald-50 p-4">
                <p className="text-emerald-700 text-sm mb-1">إجمالي الإيرادات</p>
                <p className="text-xl font-bold text-emerald-800">
                  {formatCurrency(data.total_revenue)}
                </p>
              </div>
              <div className="rounded-lg bg-rose-50 p-4">
                <p className="text-rose-700 text-sm mb-1">إجمالي المصروفات</p>
                <p className="text-xl font-bold text-rose-800">
                  {formatCurrency(data.total_expense)}
                </p>
              </div>
              <div
                className={`rounded-lg p-4 ${
                  Number(data.total_net) >= 0 ? "bg-indigo-50" : "bg-rose-50"
                }`}
              >
                <p
                  className={`text-sm mb-1 ${
                    Number(data.total_net) >= 0 ? "text-indigo-700" : "text-rose-700"
                  }`}
                >
                  صافي الربح
                </p>
                <p
                  className={`text-xl font-bold ${
                    Number(data.total_net) >= 0 ? "text-indigo-800" : "text-rose-800"
                  }`}
                >
                  {formatCurrency(data.total_net)}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}