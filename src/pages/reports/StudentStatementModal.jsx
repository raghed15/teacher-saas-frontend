import { useEffect, useState } from "react";
import api from "../../api/axios";
import StatusBadge from "../../components/reports/StatusBadge";
import EmptyState from "../../components/reports/EmptyState";

export default function StudentStatementModal({ studentId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/reports/students/${studentId}/statement`)
      .then((res) => setData(res.data))
      .catch(() => setError("تعذر تحميل كشف حساب الطالب"))
      .finally(() => setLoading(false));
  }, [studentId]);

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="font-bold text-gray-800">
            كشف حساب — {data?.student?.user?.name ?? "..."}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {loading && <p className="text-gray-400 text-center py-8">جارٍ التحميل...</p>}
          {error && <p className="text-rose-600 text-center py-8">{error}</p>}

          {data && (
            <>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500">إجمالي المطلوب</p>
                  <p className="font-bold text-gray-800 mt-1">
                    {Number(data.total_invoiced).toLocaleString()} د.أ
                  </p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500">المدفوع</p>
                  <p className="font-bold text-emerald-700 mt-1">
                    {Number(data.total_paid).toLocaleString()} د.أ
                  </p>
                </div>
                <div className="bg-rose-50 rounded-xl p-4">
                  <p className="text-sm text-gray-500">المتبقي</p>
                  <p className="font-bold text-rose-700 mt-1">
                    {Number(data.remaining_balance).toLocaleString()} د.أ
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-700 mb-2">الفواتير</h3>
                {data.invoices?.length === 0 ? (
                  <EmptyState message="لا توجد فواتير" />
                ) : (
                  <table className="w-full text-sm">
                    <thead className="text-gray-500">
                      <tr>
                        <th className="text-right py-2 font-medium">الشهر</th>
                        <th className="text-right py-2 font-medium">المجموعة</th>
                        <th className="text-right py-2 font-medium">الإجمالي</th>
                        <th className="text-right py-2 font-medium">المتبقي</th>
                        <th className="text-right py-2 font-medium">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {data.invoices?.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-2 text-gray-700">{inv.billing_month}</td>
                          <td className="py-2 text-gray-700">{inv.group?.name ?? "—"}</td>
                          <td className="py-2 text-gray-700">
                            {Number(inv.total_amount).toLocaleString()}
                          </td>
                          <td className="py-2 text-gray-700">
                            {Number(inv.remaining_amount).toLocaleString()}
                          </td>
                          <td className="py-2">
                            <StatusBadge status={inv.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div>
                <h3 className="font-semibold text-gray-700 mb-2">الدفعات</h3>
                {data.payments?.length === 0 ? (
                  <EmptyState message="لا توجد دفعات مسجلة بعد" />
                ) : (
                  <table className="w-full text-sm">
                    <thead className="text-gray-500">
                      <tr>
                        <th className="text-right py-2 font-medium">التاريخ</th>
                        <th className="text-right py-2 font-medium">المبلغ</th>
                        <th className="text-right py-2 font-medium">رقم الفاتورة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {data.payments?.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 text-gray-700">{p.payment_date}</td>
                          <td className="py-2 text-gray-700">
                            {Number(p.amount).toLocaleString()} د.أ
                          </td>
                          <td className="py-2 text-gray-700">#{p.invoice_id}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}