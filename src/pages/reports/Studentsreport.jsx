import { useEffect, useState } from "react";
import api from "../../api/axios";
import EmptyState from "../../components/reports/EmptyState";
import StudentStatementModal from "./StudentStatementModal";

export default function StudentsReport() {
  const [stages, setStages] = useState([]);
  const [centers, setCenters] = useState([]);
  const [filters, setFilters] = useState({ education_stage_id: "", center_id: "" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    api
      .get("/education-stages")
      .then((res) => setStages(res.data?.data ?? res.data ?? []))
      .catch(() => {});
    api.get("/centers").then((res) => setCenters(res.data?.data ?? res.data ?? [])).catch(() => {});
  }, []);

  const runReport = async () => {
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== "")
      );
      const res = await api.get("/reports/students", { params });
      setRows(res.data ?? []);
    } catch (e) {
      setError("تعذر تحميل تقرير الطلاب. حاول مرة أخرى.");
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
        <h1 className="text-2xl font-bold text-gray-800">تقارير الطلاب</h1>
        <p className="text-gray-500 mt-1">الأداء المالي والحضور لكل طالب</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">المرحلة التعليمية</label>
            <select
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              value={filters.education_stage_id}
              onChange={(e) =>
                setFilters({ ...filters, education_stage_id: e.target.value })
              }
            >
              <option value="">جميع المراحل</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">المركز</label>
            <select
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              value={filters.center_id}
              onChange={(e) => setFilters({ ...filters, center_id: e.target.value })}
            >
              <option value="">جميع المراكز</option>
              {centers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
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
          <h2 className="font-bold text-gray-800">الطلاب ({rows.length})</h2>
        </div>
        {rows.length === 0 ? (
          <EmptyState message="لا يوجد طلاب مطابقون" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-right px-5 py-3 font-semibold">الطالب</th>
                  <th className="text-right px-5 py-3 font-semibold">المجموعات</th>
                  <th className="text-right px-5 py-3 font-semibold">إجمالي الفواتير</th>
                  <th className="text-right px-5 py-3 font-semibold">المدفوع</th>
                  <th className="text-right px-5 py-3 font-semibold">المتبقي</th>
                  <th className="text-right px-5 py-3 font-semibold">حضور</th>
                  <th className="text-right px-5 py-3 font-semibold">غياب</th>
                  <th className="text-right px-5 py-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row) => (
                  <tr key={row.student.id}>
                    <td className="px-5 py-3 font-medium text-gray-800">
                      {row.student.user?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-gray-700">{row.groups_count}</td>
                    <td className="px-5 py-3 text-gray-700">
                      {Number(row.total_invoiced).toLocaleString()} د.أ
                    </td>
                    <td className="px-5 py-3 text-emerald-700">
                      {Number(row.total_paid).toLocaleString()} د.أ
                    </td>
                    <td className="px-5 py-3 text-rose-600 font-semibold">
                      {Number(row.remaining_balance).toLocaleString()} د.أ
                    </td>
                    <td className="px-5 py-3 text-gray-700">{row.attendance_count}</td>
                    <td className="px-5 py-3 text-gray-700">{row.absence_count}</td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => setSelectedStudent(row.student.id)}
                        className="text-indigo-600 hover:text-indigo-800 text-sm font-semibold"
                      >
                        كشف الحساب
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedStudent && (
        <StudentStatementModal
          studentId={selectedStudent}
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </div>
  );
}