import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import api from "../../api/axios";

const PERMISSION_LABELS = {
  manage_students: "إدارة الطلاب",
  manage_groups: "إدارة المجموعات",
  mark_attendance: "تسجيل الحضور",
  manage_exams: "إدارة الامتحانات",
  manage_invoices: "إدارة الفواتير",
  view_reports: "عرض التقارير",
};

export default function AssistantsList() {
  const { user } = useAuth();
  const [assistants, setAssistants] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

const canManage = ["teacher", "admin"].includes(user?.user_type?.name);
  useEffect(() => {
    fetchAssistants();
  }, []);

  async function fetchAssistants() {
    try {
      setLoading(true);
      const res = await api.get("/assistants");
      setAssistants(res.data);
    } catch (e) {
      setError(e.response?.data?.message ?? "فشل تحميل المساعدين");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("هل أنت متأكد من حذف هذا المساعد؟")) return;
    setDeletingId(id);
    try {
      await api.delete(`/assistants/${id}`);
      setAssistants((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      alert(e.response?.data?.message ?? "فشل الحذف");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">المساعدون</h1>
          <p className="text-sm text-gray-500 mt-1">إدارة مساعدي المدرس وصلاحياتهم</p>
        </div>
        {canManage  && (
          <Link
            to="/dashboard/assistants/new"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <span className="text-lg leading-none">+</span>
            إضافة مساعد
          </Link>
        )}
      </div>

      {loading && (
        <div className="flex justify-center items-center h-48 text-gray-400">
          جاري التحميل...
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-4">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {assistants.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-20 text-gray-400">
              <span className="text-5xl mb-4">👥</span>
              <p className="text-lg font-medium text-gray-600">لا يوجد مساعدون بعد</p>
              {canManage  && (
                <Link to="/dashboard/assistants/new" className="mt-4 text-blue-600 hover:underline text-sm">
                  أضف أول مساعد
                </Link>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold text-gray-600">المساعد</th>
                    <th className="px-5 py-3 font-semibold text-gray-600">التواصل</th>
                    <th className="px-5 py-3 font-semibold text-gray-600">المراكز</th>
                    <th className="px-5 py-3 font-semibold text-gray-600">الصلاحيات</th>
                    <th className="px-5 py-3 font-semibold text-gray-600">الحالة</th>
                    {canManage  && (
                      <th className="px-5 py-3 font-semibold text-gray-600">إجراءات</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {assistants.map((assistant) => (
                    <tr key={assistant.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                            {assistant.user?.name?.charAt(0) ?? "م"}
                          </div>
                          <span className="font-medium text-gray-800">{assistant.user?.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-gray-500">
                        <div>{assistant.user?.email}</div>
                        <div className="text-xs mt-0.5">{assistant.user?.phone}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1">
                          {assistant.centers?.length > 0 ? (
                            assistant.centers.map((c) => (
                              <span key={c.id} className="bg-purple-50 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                                {c.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {assistant.permissions?.length > 0 ? (
                            assistant.permissions.map((p) => (
                              <span key={p} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                                {PERMISSION_LABELS[p] ?? p}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400 text-xs">بلا صلاحيات</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${
                          assistant.user?.is_active !== false ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            assistant.user?.is_active !== false ? "bg-green-500" : "bg-red-400"
                          }`} />
                          {assistant.user?.is_active !== false ? "نشط" : "موقوف"}
                        </span>
                      </td>
                      {canManage  && (
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/dashboard/assistants/${assistant.id}/edit`}
                              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                            >
                              تعديل
                            </Link>
                            <span className="text-gray-300">|</span>
                            <button
                              onClick={() => handleDelete(assistant.id)}
                              disabled={deletingId === assistant.id}
                              className="text-sm text-red-500 hover:text-red-700 font-medium disabled:opacity-50"
                            >
                              {deletingId === assistant.id ? "جاري..." : "حذف"}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}