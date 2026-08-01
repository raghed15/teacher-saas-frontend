import { useEffect, useState } from "react";
import api from "../../api/axios";
import StatusBadge from "../../components/reports/StatusBadge";
import EmptyState from "../../components/reports/EmptyState";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ExamsReport() {
  const [groups, setGroups] = useState([]);
  const [filters, setFilters] = useState({ group_id: "", exam_id: "" });
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    api.get("/groups").then((res) => setGroups(res.data?.data ?? res.data ?? [])).catch(() => {});
  }, []);

  const runReport = async () => {
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== "")
      );
      const res = await api.get("/reports/exams", { params });
      setStats(res.data ?? []);
    } catch (e) {
      setError("تعذر تحميل تقرير الامتحانات. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">تقارير الامتحانات</h1>
        <p className="text-gray-500 mt-1">نتائج وإحصائيات الامتحانات لكل مجموعة</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">المجموعة</label>
            <select
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              value={filters.group_id}
              onChange={(e) => setFilters({ ...filters, group_id: e.target.value })}
            >
              <option value="">جميع المجموعات</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end md:col-start-3">
            <button
              onClick={runReport}
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg px-4 py-2 text-sm font-semibold transition"
            >
              {loading ? "جارٍ التحميل..." : "عرض التقرير"}
            </button>
          </div>
        </div>
        {error && <p className="text-rose-600 text-sm mt-3">{error}</p>}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">الامتحانات</h2>
        </div>
        {stats.length === 0 ? (
          <EmptyState message="لا توجد امتحانات مطابقة" />
        ) : (
          <div className="divide-y divide-gray-100">
            {stats.map((row) => {
              const exam = row.exam;
              const isOpen = expanded === exam.id;
              const avg = row.average_score;
              return (
                <div key={exam.id}>
                  <button
                    onClick={() => setExpanded(isOpen ? null : exam.id)}
                    className="w-full px-5 py-4 flex items-center justify-between text-right hover:bg-gray-50"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{exam.name}</p>
                      <p className="text-sm text-gray-500">
                        {exam.group?.name ?? "—"} · {formatDate(exam.date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-6 text-sm">
                      <span className="text-gray-600">
                        عدد الطلاب: <b className="text-gray-800">{row.students_count}</b>
                      </span>
                      <span className="text-emerald-600">
                        ناجح: <b>{row.passed}</b>
                      </span>
                      <span className="text-rose-600">
                        راسب: <b>{row.failed}</b>
                      </span>
                      <span className="text-amber-600">
                        غائب: <b>{row.absent}</b>
                      </span>
                      <span className="text-indigo-700">
                        المعدل: <b>{avg ? Number(avg).toFixed(1) : "—"}</b>
                      </span>
                      <span className="text-gray-400">{isOpen ? "▲" : "▼"}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="text-gray-500">
                          <tr>
                            <th className="text-right py-2 font-medium">الطالب</th>
                            <th className="text-right py-2 font-medium">الدرجة</th>
                            <th className="text-right py-2 font-medium">الحالة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {(exam.results ?? []).map((res) => (
                            <tr key={res.id}>
                              <td className="py-2 text-gray-700">
                                {res.student?.user?.name ?? "—"}
                              </td>
                              <td className="py-2 text-gray-700">
                                {res.status === "absent" ? "—" : res.score}
                              </td>
                              <td className="py-2">
                                <StatusBadge status={res.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}