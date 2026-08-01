import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

const ALL_PERMISSIONS = [
  { key: "manage_students", label: "إدارة الطلاب" },
  { key: "manage_groups", label: "إدارة المجموعات" },
  { key: "mark_attendance", label: "تسجيل الحضور" },
  { key: "manage_exams", label: "إدارة الامتحانات" },
  { key: "manage_invoices", label: "إدارة الفواتير" },
  { key: "view_reports", label: "عرض التقارير" },
];

export default function AssistantForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = Boolean(id);
  const isAdmin = ["admin"].includes(user?.role ?? user?.userType?.name ?? user?.user_type?.name);

  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    permissions: [],
    center_ids: [],
    is_active: true,
  });

  // Load centers
  useEffect(() => {
    api.get("/centers")
      .then((res) => setCenters(res.data?.data ?? res.data ?? []))
      .catch(() => {});
  }, []);

  // Load assistant data in edit mode
  useEffect(() => {
    if (!isEdit) return;
    api.get(`/assistants/${id}`)
      .then((res) => {
        const data = res.data;
        setForm({
          name: data.user?.name ?? "",
          email: data.user?.email ?? "",
          phone: data.user?.phone ?? "",
          password: "",
          permissions: data.permissions ?? [],
          center_ids: data.centers?.map((c) => c.id) ?? [],
          is_active: data.user?.is_active !== false,
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function togglePermission(key) {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((p) => p !== key)
        : [...prev.permissions, key],
    }));
  }

  function toggleCenter(centerId) {
    setForm((prev) => ({
      ...prev,
      center_ids: prev.center_ids.includes(centerId)
        ? prev.center_ids.filter((c) => c !== centerId)
        : [...prev.center_ids, centerId],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);

    const payload = { ...form };
    if (isEdit && !payload.password) delete payload.password;

    try {
      if (isEdit) {
        await api.put(`/assistants/${id}`, payload);
      } else {
        await api.post("/assistants", payload);
      }
      navigate("/assistants");
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;
      if (status === 422) {
        setErrors(data.errors ?? {});
      } else {
        setErrors({ general: data?.message ?? "فشل الحفظ" });
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48 text-gray-400">
        جاري التحميل...
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate("/assistants")}
          className="text-sm text-gray-500 hover:text-gray-700 mb-2 flex items-center gap-1"
        >
          ← العودة للمساعدين
        </button>
        <h1 className="text-2xl font-bold text-gray-800">
          {isEdit ? "تعديل المساعد" : "إضافة مساعد جديد"}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {errors.general && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
            {errors.general}
          </div>
        )}

        {/* Personal Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="font-semibold text-gray-700 text-base">البيانات الشخصية</h2>

          <Field label="الاسم الكامل" error={errors.name?.[0]}>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="اسم المساعد"
              className={inputCls(errors.name)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="البريد الإلكتروني" error={errors.email?.[0]}>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="example@email.com"
                className={inputCls(errors.email)}
                dir="ltr"
              />
            </Field>
            <Field label="رقم الهاتف" error={errors.phone?.[0]}>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="07xxxxxxxxx"
                className={inputCls(errors.phone)}
                dir="ltr"
              />
            </Field>
          </div>

          <Field
            label={isEdit ? "كلمة المرور (اتركها فارغة إن لم تريد تغييرها)" : "كلمة المرور"}
            error={errors.password?.[0]}
          >
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className={inputCls(errors.password)}
              dir="ltr"
            />
          </Field>

          {/* حالة النشاط */}
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm font-medium text-gray-700">حساب نشط</span>
          </label>
        </div>

        {/* Centers */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 text-base mb-3">
            المراكز المسموحة
            {errors.center_ids && (
              <span className="text-red-500 text-xs font-normal mr-2">
                {errors.center_ids[0]}
              </span>
            )}
          </h2>
          {centers.length === 0 ? (
            <p className="text-sm text-gray-400">لا توجد مراكز متاحة</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {centers.map((center) => {
                const active = form.center_ids.includes(center.id);
                return (
                  <button
                    key={center.id}
                    type="button"
                    onClick={() => toggleCenter(center.id)}
                    className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                      active
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-white text-gray-600 border-gray-300 hover:border-purple-400"
                    }`}
                  >
                    {center.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Permissions */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 text-base mb-3">الصلاحيات</h2>
          <div className="grid grid-cols-2 gap-3">
            {ALL_PERMISSIONS.map(({ key, label }) => {
              const active = form.permissions.includes(key);
              return (
                <label
                  key={key}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all select-none ${
                    active
                      ? "bg-blue-50 border-blue-400 text-blue-700"
                      : "bg-white border-gray-200 text-gray-600 hover:border-blue-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => togglePermission(key)}
                    className="accent-blue-600 w-4 h-4"
                  />
                  <span className="text-sm font-medium">{label}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={() => navigate("/assistants")}
            className="px-5 py-2 rounded-lg border border-gray-300 text-gray-600 text-sm hover:bg-gray-50"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-60 transition-colors"
          >
            {submitting ? "جاري الحفظ..." : isEdit ? "حفظ التعديلات" : "إضافة المساعد"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-600 mb-1">{label}</label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function inputCls(err) {
  return `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
    err ? "border-red-400 bg-red-50" : "border-gray-300"
  }`;
}