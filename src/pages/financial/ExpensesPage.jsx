import { useEffect, useState, useCallback } from "react";
import api from "../../api/axios";

export default function ExpensesPage() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ total_income: 0, total_expense: 0, net_profit: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [centers, setCenters] = useState([]);
  
  const [form, setForm] = useState({ type: "expense", amount: "", description: "", center_id: "", date: new Date().toISOString().slice(0, 10) });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [transRes, sumRes, centRes] = await Promise.all([
        api.get("/transactions"),
        api.get("/transactions/summary"),
        api.get("/centers")
      ]);
      setTransactions(transRes.data.data ?? transRes.data);
      setSummary(sumRes.data);
      setCenters(centRes.data.data ?? centRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/transactions", form);
      setShowForm(false);
      setForm({ type: "expense", amount: "", description: "", center_id: "", date: new Date().toISOString().slice(0, 10) });
      fetchAll();
    } catch (err) {
      alert("فشل إضافة المعاملة");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("تأكيد الحذف؟")) return;
    try {
      await api.delete(`/transactions/${id}`);
      fetchAll();
    } catch (err) {
      alert("فشل الحذف");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">المصروفات والإيرادات</h1>
          <p className="text-sm text-gray-500 mt-0.5">إدارة الحركات المالية للمراكز والمدرسين</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          ➕ إضافة حركة جديدة
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-100">
          <p className="text-xs font-medium mb-1 opacity-80">إجمالي الإيرادات</p>
          <p className="text-2xl font-bold">{summary.total_income} ج.م</p>
        </div>
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-100">
          <p className="text-xs font-medium mb-1 opacity-80">إجمالي المصروفات</p>
          <p className="text-2xl font-bold">{summary.total_expense} ج.م</p>
        </div>
        <div className="bg-indigo-50 text-indigo-700 p-4 rounded-xl border border-indigo-100">
          <p className="text-xs font-medium mb-1 opacity-80">صافي الربح</p>
          <p className="text-2xl font-bold">{summary.net_profit} ج.م</p>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-500">التاريخ</th>
                <th className="px-4 py-3 font-medium text-gray-500">النوع</th>
                <th className="px-4 py-3 font-medium text-gray-500">المبلغ</th>
                <th className="px-4 py-3 font-medium text-gray-500">البيان</th>
                <th className="px-4 py-3 font-medium text-gray-500">المركز</th>
                <th className="px-4 py-3 font-medium text-gray-500">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">جاري التحميل...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">لا توجد حركات مالية</td></tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id} className="border-t border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-600">{new Date(t.date).toLocaleDateString("ar-EG")}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${t.type === 'income' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {t.type === 'income' ? 'إيراد' : 'مصروف'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{t.amount}</td>
                    <td className="px-4 py-3 text-gray-600">{t.description || "—"}</td>
                    <td className="px-4 py-3 text-gray-600">{t.center?.name || "عام"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDelete(t.id)} className="text-red-500 hover:text-red-700 text-xs">حذف</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold mb-4">إضافة حركة مالية</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 cursor-pointer border p-3 rounded-lg hover:bg-gray-50">
                  <input type="radio" name="type" value="expense" checked={form.type === 'expense'} onChange={(e) => setForm({...form, type: e.target.value})} className="accent-indigo-600" />
                  <span className="text-sm font-medium text-red-600">مصروف</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer border p-3 rounded-lg hover:bg-gray-50">
                  <input type="radio" name="type" value="income" checked={form.type === 'income'} onChange={(e) => setForm({...form, type: e.target.value})} className="accent-indigo-600" />
                  <span className="text-sm font-medium text-emerald-600">إيراد</span>
                </label>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المبلغ</label>
                <input type="number" required value={form.amount} onChange={(e) => setForm({...form, amount: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">البيان / الوصف</label>
                <input type="text" required value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">المركز (اختياري)</label>
                <select value={form.center_id} onChange={(e) => setForm({...form, center_id: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300">
                  <option value="">عام (للمدرس)</option>
                  {centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">التاريخ</label>
                <input type="date" required value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} className="w-full border border-gray-200 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">إلغاء</button>
                <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium">حفظ</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
