import { Link } from "react-router-dom";

const REPORTS = [
  {
    to: "/reports/students",
    label: "تقارير الطلاب",
    desc: "الأداء المالي والحضور لكل طالب",
    icon: "🎓",
    color: "bg-indigo-50 text-indigo-700",
  },
  {
    to: "/reports/financial",
    label: "التقارير المالية",
    desc: "إيرادات، مصروفات، صافي الربح، والفواتير المتأخرة",
    icon: "💰",
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    to: "/reports/exams",
    label: "تقارير الامتحانات",
    desc: "نتائج وإحصائيات الامتحانات لكل مجموعة",
    icon: "📝",
    color: "bg-amber-50 text-amber-700",
  },
];

export default function ReportsHub() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">التقارير</h1>
        <p className="text-gray-500 mt-1">اختر نوع التقرير الذي تريد عرضه</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {REPORTS.map((r) => (
          <Link
            key={r.to}
            to={r.to}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:border-indigo-200 transition-all flex flex-col gap-3"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${r.color}`}>
              {r.icon}
            </div>
            <div>
              <h2 className="font-bold text-gray-800">{r.label}</h2>
              <p className="text-sm text-gray-500 mt-1">{r.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}