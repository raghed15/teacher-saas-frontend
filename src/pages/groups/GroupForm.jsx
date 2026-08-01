import { useState, useEffect } from "react";
import api from "../../api/axios";

const DAYS = [
  { key: "sun", label: "الأحد" },
  { key: "mon", label: "الإثنين" },
  { key: "tue", label: "الثلاثاء" },
  { key: "wed", label: "الأربعاء" },
  { key: "thu", label: "الخميس" },
  { key: "fri", label: "الجمعة" },
  { key: "sat", label: "السبت" },
];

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
        error ? "border-red-300 focus:ring-red-200" : "border-gray-200 focus:ring-indigo-200 focus:border-indigo-400"
      }`}
      {...props}
    />
  );
}

function Select({ error, children, ...props }) {
  return (
    <select
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors bg-white ${
        error ? "border-red-300 focus:ring-red-200" : "border-gray-200 focus:ring-indigo-200 focus:border-indigo-400"
      }`}
      {...props}
    >
      {children}
    </select>
  );
}

// Schedule builder: list of {day, time} entries
function ScheduleBuilder({ value = [], onChange }) {
  const toggleDay = (day) => {
    const exists = value.find((s) => s.day === day);
    if (exists) {
      onChange(value.filter((s) => s.day !== day));
    } else {
      onChange([...value, { day, time: "16:00" }]);
    }
  };

  const setTime = (day, time) => {
    onChange(value.map((s) => (s.day === day ? { ...s, time } : s)));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {DAYS.map((d) => {
          const selected = value.find((s) => s.day === d.key);
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => toggleDay(d.key)}
              className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                selected
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "border-gray-200 text-gray-600 hover:border-indigo-300"
              }`}
            >
              {d.label}
            </button>
          );
        })}
      </div>
      {value.length > 0 && (
        <div className="space-y-2 pt-1">
          {value.map((s) => {
            const day = DAYS.find((d) => d.key === s.day);
            return (
              <div key={s.day} className="flex items-center gap-3">
                <span className="text-sm text-gray-600 w-20 shrink-0">{day?.label}</span>
                <input
                  type="time"
                  value={s.time ?? ""}
                  onChange={(e) => setTime(s.day, e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const EMPTY_FORM = {
  name: "",
  center_id: "",
  education_stage_id: "",
  monthly_price: "",
  schedule: [],
};

export default function GroupForm({ group, onClose, onSaved }) {
  const isEdit = !!group;

  const [form, setForm] = useState(() => {
    if (!group) return EMPTY_FORM;
    return {
      name: group.name ?? "",
      center_id: group.center_id ?? "",
      education_stage_id: group.education_stage_id ?? "",
      monthly_price: group.monthly_price ?? "",
      schedule: group.schedule ?? [],
    };
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [centers, setCenters] = useState([]);
  const [stages, setStages] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/centers"), api.get("/education-stages")])
      .then(([cRes, sRes]) => {
        setCenters(cRes.data.data ?? cRes.data);
        setStages(sRes.data.data ?? sRes.data);
      })
      .catch(console.error)
      .finally(() => setLoadingMeta(false));
  }, []);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "اسم المجموعة مطلوب";
    if (!form.center_id) newErrors.center_id = "المركز مطلوب";
    if (!form.education_stage_id) newErrors.education_stage_id = "المرحلة التعليمية مطلوبة";
    if (!form.monthly_price) newErrors.monthly_price = "السعر الشهري مطلوب";
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setSaving(true);
    setErrors({});

    try {
      const payload = {
        name: form.name,
        center_id: Number(form.center_id),
        education_stage_id: Number(form.education_stage_id),
        monthly_price: Number(form.monthly_price),
        schedule: form.schedule,
      };

      if (isEdit) {
        await api.put(`/groups/${group.id}`, payload);
      } else {
        await api.post("/groups", payload);
      }
      onSaved();
    } catch (err) {
      const serverErrors = err.response?.data?.errors ?? {};
      setErrors(Object.fromEntries(
        Object.entries(serverErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
      ));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">
            {isEdit ? "تعديل المجموعة" : "إضافة مجموعة جديدة"}
          </h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 text-xl">×</button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-6 py-5 space-y-5">
            {/* Basic info */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">معلومات المجموعة</h3>
              <div className="space-y-4">
                <Field label="اسم المجموعة" error={errors.name} required>
                  <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="مثال: مجموعة الصف التاسع - صباحية" error={errors.name} />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="المركز" error={errors.center_id} required>
                    <Select value={form.center_id} onChange={(e) => set("center_id", e.target.value)} disabled={loadingMeta} error={errors.center_id}>
                      <option value="">— اختر —</option>
                      {centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="المرحلة التعليمية" error={errors.education_stage_id} required>
                    <Select value={form.education_stage_id} onChange={(e) => set("education_stage_id", e.target.value)} disabled={loadingMeta} error={errors.education_stage_id}>
                      <option value="">— اختر —</option>
                      {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Select>
                  </Field>
                </div>
                <Field label="السعر الشهري (د.أ)" error={errors.monthly_price} required>
                  <Input type="number" min="0" step="0.01" value={form.monthly_price} onChange={(e) => set("monthly_price", e.target.value)} placeholder="0.00" error={errors.monthly_price} />
                </Field>
              </div>
            </div>

            {/* Schedule */}
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">الجدول الأسبوعي</h3>
              <ScheduleBuilder value={form.schedule} onChange={(v) => set("schedule", v)} />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">إلغاء</button>
            <button type="submit" disabled={saving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 flex items-center gap-2">
              {saving && <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>}
              {saving ? "جاري الحفظ..." : isEdit ? "حفظ التعديلات" : "إضافة المجموعة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}