import { useEffect, useState } from "react";
import api from "../../api/axios";
import StatCard from "../../components/reports/StatCard";
import StatusBadge from "../../components/reports/StatusBadge";
import CategoryBars from "../../components/reports/CategoryBars";
import EmptyState from "../../components/reports/EmptyState";

function todayMinus(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export default function FinancialReport() {
  const [centers, setCenters] = useState([]);
  const [filters, setFilters] = useState({
    center_id: "",
    start_date: todayMinus(30),
    end_date: new Date().toISOString().slice(0, 10),
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/centers").then((res) => setCenters(res.data?.data ?? res.data ?? [])).catch(() => {});
  }, []);

  const runReport = async () => {
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== "")
      );
      const res = await api.get("/reports/financial", { params });
      setData(res.data);
    } catch (e) {
      setError("تعذر تحميل التقرير المالي. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const overdue = data?.overdue_invoices ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">التقارير المالية</h1>
        <p className="text-gray-500 mt-1">
          إيرادات، مصروفات، صافي الربح، والفواتير المتأخرة
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

          <div>
            <label className="block text-sm text-gray-600 mb-1">من تاريخ</label>
            <input
              type="date"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">إلى تاريخ</label>
            <input
              type="date"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            />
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

      {data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              label="إجمالي الإيرادات"
              value={`${Number(data.total_revenue).toLocaleString()} د.أ`}
              icon="💰"
              tone="green"
            />
            <StatCard
              label="إجمالي المصروفات"
              value={`${Number(data.total_expense).toLocaleString()} د.أ`}
              icon="📉"
              tone="red"
            />
            <StatCard
              label="صافي الربح"
              value={`${Number(data.net_profit).toLocaleString()} د.أ`}
              icon="📈"
              tone={data.net_profit >= 0 ? "blue" : "red"}
            />
            <StatCard
              label="إجمالي الفواتير المتأخرة"
              value={`${Number(data.overdue_total).toLocaleString()} د.أ`}
              icon="⚠️"
              tone="yellow"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-bold text-gray-800 mb-4">الإيرادات حسب الفئة</h2>
              <CategoryBars data={data.revenue_by_category} tone="indigo" />
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-bold text-gray-800 mb-4">المصروفات حسب الفئة</h2>
              <CategoryBars data={data.expense_by_category} tone="rose" />
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">الفواتير المتأخرة</h2>
            </div>
            {overdue.length === 0 ? (
              <EmptyState message="لا توجد فواتير متأخرة" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="text-right px-5 py-3 font-semibold">رقم الفاتورة</th>
                      <th className="text-right px-5 py-3 font-semibold">الطالب / المجموعة</th>
                      <th className="text-right px-5 py-3 font-semibold">المبلغ الإجمالي</th>
                      <th className="text-right px-5 py-3 font-semibold">المتبقي</th>
                      <th className="text-right px-5 py-3 font-semibold">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {overdue.map((inv) => (
                      <tr key={inv.id}>
                        <td className="px-5 py-3 text-gray-700">#{inv.id}</td>
                        <td className="px-5 py-3 text-gray-700">
                          {inv.group?.name ?? inv.student?.user?.name ?? "—"}
                        </td>
                        <td className="px-5 py-3 text-gray-700">
                          {Number(inv.total_amount).toLocaleString()} د.أ
                        </td>
                        <td className="px-5 py-3 font-semibold text-rose-600">
                          {Number(inv.remaining_amount).toLocaleString()} د.أ
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={inv.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}