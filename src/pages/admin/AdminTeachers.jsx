import { useEffect, useState } from "react";
import api from "../../api/axios";

function Field({ label, error, children, required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function Input({ error, ...props }) {
  return (
    <input
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${
        error
          ? "border-red-300 focus:ring-red-200"
          : "border-gray-200 focus:ring-indigo-200 focus:border-indigo-400"
      }`}
      {...props}
    />
  );
}

const EMPTY_FORM = { name: "", email: "", phone: "", password: "", subject: "" };

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchTeachers = () => {
    setLoading(true);
    api
      .get("/admin/teachers")
      .then((res) => setTeachers(res.data))
      .catch(() => setError("حدث خطأ أثناء تحميل قائمة المعلمين"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleToggle = async (teacher) => {
    const action = teacher.user?.is_active ? "تعطيل" : "تفعيل";
    if (!window.confirm(`متأكد من ${action} حساب هذا المعلم؟`)) return;

    setTogglingId(teacher.id);
    try {
      await api.put(`/admin/teachers/${teacher.id}/toggle-active`);
      fetchTeachers();
    } catch {
      setError("حدث خطأ أثناء تنفيذ العملية");
    } finally {
      setTogglingId(null);
    }
  };

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const openForm = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "الاسم مطلوب";
    if (!form.email.trim()) newErrors.email = "البريد الإلكتروني مطلوب";
    if (!form.phone.trim()) newErrors.phone = "رقم الهاتف مطلوب";
    if (!form.password.trim()) newErrors.password = "كلمة المرور مطلوبة";
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      await api.post("/admin/teachers", form);
      setShowForm(false);
      fetchTeachers();
    } catch (err) {
      const serverErrors = err.response?.data?.errors ?? {};
      const flat = Object.fromEntries(
        Object.entries(serverErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
      );
      if (Object.keys(flat).length) {
        setErrors(flat);
      } else {
        setErrors({ general: err.response?.data?.message ?? "فشل إضافة المعلم" });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">إدارة المعلمين</h1>
          <p className="text-gray-500 text-sm mt-1">تفعيل أو تعطيل حسابات المعلمين بالمنصة</p>
        </div>
        <button
          onClick={openForm}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <span className="text-lg leading-none">+</span>
          إضافة معلم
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
        ) : teachers.length === 0 ? (
          <p className="text-gray-400 text-center py-10">لا يوجد معلمون بعد</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="text-gray-500 border-b border-gray-100">
                  <th className="py-2 font-medium">الاسم</th>
                  <th className="py-2 font-medium">البريد الإلكتروني</th>
                  <th className="py-2 font-medium">عدد الطلاب</th>
                  <th className="py-2 font-medium">عدد المجموعات</th>
                  <th className="py-2 font-medium">عدد المراكز</th>
                  <th className="py-2 font-medium">الحالة</th>
                  <th className="py-2 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t) => (
                  <tr key={t.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 text-gray-800 font-medium">{t.user?.name || "—"}</td>
                    <td className="py-3 text-gray-600">{t.user?.email || "—"}</td>
                    <td className="py-3 text-gray-600">{t.students_count ?? 0}</td>
                    <td className="py-3 text-gray-600">{t.groups_count ?? 0}</td>
                    <td className="py-3 text-gray-600">{t.centers_count ?? 0}</td>
                    <td className="py-3">
                      {t.user?.is_active ? (
                        <span className="bg-green-50 text-green-600 text-xs px-2 py-1 rounded-full">مفعّل</span>
                      ) : (
                        <span className="bg-red-50 text-red-600 text-xs px-2 py-1 rounded-full">معطّل</span>
                      )}
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => handleToggle(t)}
                        disabled={togglingId === t.id}
                        className={`text-sm px-3 py-1 rounded-lg disabled:opacity-50 ${
                          t.user?.is_active
                            ? "bg-red-50 text-red-600 hover:bg-red-100"
                            : "bg-green-50 text-green-600 hover:bg-green-100"
                        }`}
                      >
                        {togglingId === t.id ? "..." : t.user?.is_active ? "تعطيل" : "تفعيل"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && closeForm()}
        >
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-800">إضافة معلم جديد</h2>
              <button
                onClick={closeForm}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors text-xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
              <div className="px-6 py-5 space-y-4">
                {errors.general && (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
                    {errors.general}
                  </div>
                )}

                <Field label="الاسم الكامل" error={errors.name} required>
                  <Input
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="أحمد محمد"
                    error={errors.name}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="البريد الإلكتروني" error={errors.email} required>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
                      placeholder="teacher@example.com"
                      error={errors.email}
                      dir="ltr"
                    />
                  </Field>
                  <Field label="رقم الهاتف" error={errors.phone} required>
                    <Input
                      value={form.phone}
                      onChange={(e) => set("phone", e.target.value)}
                      placeholder="07xxxxxxxx"
                      error={errors.phone}
                      dir="ltr"
                    />
                  </Field>
                </div>

                <Field label="كلمة المرور" error={errors.password} required>
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                    placeholder="••••••••"
                    error={errors.password}
                    dir="ltr"
                  />
                </Field>

                <Field label="التخصص / المادة" error={errors.subject}>
                  <Input
                    value={form.subject}
                    onChange={(e) => set("subject", e.target.value)}
                    placeholder="مثال: رياضيات"
                    error={errors.subject}
                  />
                </Field>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 flex items-center gap-2"
                >
                  {saving ? "جاري الحفظ..." : "إضافة المعلم"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}