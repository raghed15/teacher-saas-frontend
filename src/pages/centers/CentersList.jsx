import { useEffect, useState } from "react";
import api from "../../api/axios";

const emptyForm = { name: "", address: "", phone: "", commission_rate: "" };

export default function CentersList() {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchCenters = () => {
    setLoading(true);
    api
      .get("/centers")
      .then((res) => setCenters(res.data.data || res.data))
      .catch(() => setError("حدث خطأ أثناء تحميل المراكز"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCenters();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormErrors({});
    setShowModal(true);
  };

  const openEditModal = (center) => {
    setEditingId(center.id);
    setForm({
      name: center.name || "",
      address: center.address || "",
      phone: center.phone || "",
      commission_rate: center.commission_rate ?? "",
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormErrors({});
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});
    try {
      if (editingId) {
        await api.put(`/centers/${editingId}`, form);
      } else {
        await api.post("/centers", form);
      }
      closeModal();
      fetchCenters();
    } catch (err) {
      if (err.response?.status === 422) {
        setFormErrors(err.response.data.errors || {});
      } else {
        setError("حدث خطأ أثناء الحفظ");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("متأكد من حذف هذا المركز؟")) return;
    try {
      await api.delete(`/centers/${id}`);
      fetchCenters();
    } catch {
      setError("حدث خطأ أثناء الحذف");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">المراكز</h1>
          <p className="text-gray-500 text-sm mt-1">إدارة المراكز التعليمية</p>
        </div>
        <button
          onClick={openCreateModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          + إضافة مركز
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        {loading ? (
          <p className="text-gray-400 text-center py-10">جاري التحميل...</p>
        ) : centers.length === 0 ? (
          <p className="text-gray-400 text-center py-10">لا توجد مراكز بعد</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="text-gray-500 border-b border-gray-100">
                  <th className="py-2 font-medium">الاسم</th>
                  <th className="py-2 font-medium">العنوان</th>
                  <th className="py-2 font-medium">الهاتف</th>
                  <th className="py-2 font-medium">نسبة العمولة %</th>
                  <th className="py-2 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {centers.map((c) => (
                  <tr key={c.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 text-gray-800 font-medium">{c.name}</td>
                    <td className="py-3 text-gray-600">{c.address || "—"}</td>
                    <td className="py-3 text-gray-600">{c.phone || "—"}</td>
                    <td className="py-3 text-gray-600">{c.commission_rate ?? "—"}</td>
                    <td className="py-3">
                      <button
                        onClick={() => openEditModal(c)}
                        className="text-indigo-600 hover:underline ml-3 text-sm"
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="text-red-600 hover:underline text-sm"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">
              {editingId ? "تعديل مركز" : "إضافة مركز جديد"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">الاسم</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                {formErrors.name && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.name[0]}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">العنوان</label>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                {formErrors.address && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.address[0]}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">الهاتف</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                {formErrors.phone && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.phone[0]}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">نسبة العمولة % (0 - 100)</label>
                <input
                  name="commission_rate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.commission_rate}
                  onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                {formErrors.commission_rate && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.commission_rate[0]}</p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "جاري الحفظ..." : "حفظ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}