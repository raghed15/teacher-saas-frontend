import { useState, useEffect } from "react";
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

function Select({ error, children, ...props }) {
  return (
    <select
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors bg-white ${
        error
          ? "border-red-300 focus:ring-red-200"
          : "border-gray-200 focus:ring-indigo-200 focus:border-indigo-400"
      }`}
      {...props}
    >
      {children}
    </select>
  );
}

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  parent_name: "",
  parent_phone: "",
  education_stage_id: "",
  barcode: "",
  notes: "",
  center_ids: [],
};

export default function StudentForm({ student, onClose, onSaved }) {
  const isEdit = !!student;

  const [form, setForm] = useState(() => {
    if (!student) return EMPTY_FORM;
    return {
      name: student.user?.name ?? "",
      email: student.user?.email ?? "",
      phone: student.user?.phone ?? "",
      password: "",
      parent_name: student.parent_name ?? "",
      parent_phone: student.parent_phone ?? "",
      education_stage_id: student.education_stage_id ?? "",
      barcode: student.barcode ?? "",
      notes: student.notes ?? "",
      center_ids: student.centers?.map((c) => c.id) ?? [],
    };
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [educationStages, setEducationStages] = useState([]);
  const [centers, setCenters] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/education-stages"), api.get("/centers")])
      .then(([stagesRes, centersRes]) => {
        setEducationStages(stagesRes.data.data ?? stagesRes.data);
        setCenters(centersRes.data.data ?? centersRes.data);
      })
      .catch(console.error)
      .finally(() => setLoadingMeta(false));
  }, []);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const toggleCenter = (id) => {
    setForm((f) => ({
      ...f,
      center_ids: f.center_ids.includes(id)
        ? f.center_ids.filter((c) => c !== id)
        : [...f.center_ids, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic client-side validation
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "الاسم مطلوب";
    if (!form.parent_phone.trim()) newErrors.parent_phone = "هاتف ولي الأمر مطلوب";
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    setErrors({});

    try {
      const payload = {
        name: form.name,
        email: form.email || undefined,
        phone: form.phone || undefined,
        parent_name: form.parent_name || undefined,
        parent_phone: form.parent_phone,
        education_stage_id: form.education_stage_id || undefined,
        barcode: form.barcode || undefined,
        notes: form.notes || undefined,
        center_ids: form.center_ids,
      };

      if (form.password) payload.password = form.password;

      if (isEdit) {
        // update requires email
        payload.email = form.email;
        await api.put(`/students/${student.id}`, payload);
      } else {
        await api.post("/students", payload);
      }

      onSaved();
    } catch (err) {
      const status = err.response?.status;
      const responseData = err.response?.data ?? {};

      // خطأ حد الاشتراك → نظهر رسالة واضحة ورابط الترقية
      if (status === 403 && responseData.upgrade_link) {
        setErrors({ _limit: responseData.message });
      } else {
        const serverErrors = responseData.errors ?? {};
        const flat = Object.fromEntries(
          Object.entries(serverErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
        );
        // إذا ما كانت ما في زي errors ولكن في message
        if (Object.keys(flat).length === 0 && responseData.message) {
          setErrors({ _general: responseData.message });
        } else {
          setErrors(flat);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">
            {isEdit ? "تعديل بيانات الطالب" : "إضافة طالب جديد"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors text-xl"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-6 py-5 space-y-5">

            {/* رسالة خطأ حد الاشتراك */}
            {errors._limit && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
                <p className="font-bold mb-1">⚠️ تجاوزت حد الباقة</p>
                <p>{errors._limit}</p>
                <a href="/dashboard/subscription" className="inline-block mt-2 text-indigo-600 underline font-medium">
                  → اضغط هنا لترقية الباقة
                </a>
              </div>
            )}
            {errors._general && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-sm">
                {errors._general}
              </div>
            )}

            {/* Section: معلومات الطالب */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                معلومات الطالب
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="الاسم الكامل" error={errors.name} required>
                  <Input
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    placeholder="أحمد محمد"
                    error={errors.name}
                  />
                </Field>
                <Field label="البريد الإلكتروني" error={errors.email}>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="student@example.com"
                    error={errors.email}
                  />
                </Field>
                <Field label="رقم الهاتف" error={errors.phone}>
                  <Input
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    placeholder="07xxxxxxxx"
                    error={errors.phone}
                  />
                </Field>
                <Field
                  label={isEdit ? "كلمة المرور الجديدة (اتركها فارغة للإبقاء)" : "كلمة المرور"}
                  error={errors.password}
                >
                  <Input
                    type="password"
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                    placeholder={isEdit ? "اتركها فارغة إن لم تريد التغيير" : "الافتراضي: 12345678"}
                    error={errors.password}
                  />
                </Field>
              </div>
            </div>

            {/* Section: ولي الأمر */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                ولي الأمر
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="اسم ولي الأمر" error={errors.parent_name}>
                  <Input
                    value={form.parent_name}
                    onChange={(e) => set("parent_name", e.target.value)}
                    placeholder="محمد أحمد"
                    error={errors.parent_name}
                  />
                </Field>
                <Field label="هاتف ولي الأمر" error={errors.parent_phone} required>
                  <Input
                    value={form.parent_phone}
                    onChange={(e) => set("parent_phone", e.target.value)}
                    placeholder="07xxxxxxxx"
                    error={errors.parent_phone}
                  />
                </Field>
              </div>
            </div>

            {/* Section: التصنيف */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                التصنيف
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="المرحلة التعليمية" error={errors.education_stage_id}>
                  <Select
                    value={form.education_stage_id}
                    onChange={(e) => set("education_stage_id", e.target.value)}
                    disabled={loadingMeta}
                    error={errors.education_stage_id}
                  >
                    <option value="">— اختر المرحلة —</option>
                    {educationStages.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="باركود الطالب" error={errors.barcode}>
                  <Input
                    value={form.barcode}
                    onChange={(e) => set("barcode", e.target.value)}
                    placeholder="يُولَّد تلقائياً إن تُرك فارغاً"
                    error={errors.barcode}
                  />
                </Field>
              </div>

              {/* Centers multi-select */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  المراكز
                </label>
                {loadingMeta ? (
                  <div className="text-sm text-gray-400">جاري التحميل...</div>
                ) : centers.length === 0 ? (
                  <div className="text-sm text-gray-400">لا توجد مراكز</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {centers.map((c) => {
                      const selected = form.center_ids.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCenter(c.id)}
                          className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                            selected
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "border-gray-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600"
                          }`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Section: ملاحظات */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                ملاحظات
              </h3>
              <textarea
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                rows={3}
                placeholder="أي ملاحظات إضافية عن الطالب..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {saving && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {saving ? "جاري الحفظ..." : isEdit ? "حفظ التعديلات" : "إضافة الطالب"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}