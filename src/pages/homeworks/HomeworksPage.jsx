import { useEffect, useState, useMemo, useRef } from "react";
import api from "../../api/axios";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
}

const STATUS_CONFIG = {
  pending:   { label: "لم يسلّم",          color: "bg-amber-100 text-amber-700" },
  submitted: { label: "بانتظار التصحيح",   color: "bg-blue-100 text-blue-700" },
  graded:    { label: "تم التصحيح",        color: "bg-emerald-100 text-emerald-700" },
  late:      { label: "فات الموعد",        color: "bg-rose-100 text-rose-700" },
};

function Badge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "bg-gray-100 text-gray-600" };
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cfg.color}`}>{cfg.label}</span>;
}

// ─── مودال إنشاء/تعديل الواجب ────────────────────────────────────────────────
function HomeworkFormModal({ homework, groups, onClose, onSaved }) {
  const isEdit = !!homework;
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    group_id:    homework?.group?.id ?? "",
    title:       homework?.title ?? "",
    description: homework?.description ?? "",
    due_date:    homework?.due_date ? homework.due_date.slice(0, 16) : "",
    max_score:   homework?.max_score ?? 10,
  });
  const [removeFile, setRemoveFile] = useState(false);
  const [errors, setErrors]   = useState({});
  const [saving, setSaving]   = useState(false);

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: null })); };

  async function handleSubmit(e) {
    e.preventDefault();
    const newErrors = {};
    if (!form.group_id)      newErrors.group_id  = "اختر المجموعة";
    if (!form.title.trim())  newErrors.title     = "العنوان مطلوب";
    if (!form.due_date)      newErrors.due_date  = "تاريخ التسليم مطلوب";
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setSaving(true);
    try {
      // نستخدم FormData لأن فيه احتمال رفع ملف
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      const file = fileInputRef.current?.files?.[0];
      if (file) fd.append("file", file);
      if (isEdit && removeFile) fd.append("remove_file", "1");

      if (isEdit) {
        fd.append("_method", "PUT");
        await api.post(`/homeworks/${homework.id}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        await api.post("/homeworks", fd, { headers: { "Content-Type": "multipart/form-data" } });
      }
      onSaved();
    } catch (err) {
      const flat = Object.fromEntries(
        Object.entries(err.response?.data?.errors ?? {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
      );
      setErrors(flat);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-gray-800">{isEdit ? "تعديل الواجب" : "إنشاء واجب جديد"}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* المجموعة */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">المجموعة <span className="text-red-500">*</span></label>
            <select
              value={form.group_id}
              onChange={e => set("group_id", e.target.value)}
              disabled={isEdit}
              className={`w-full border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 ${errors.group_id ? "border-red-300" : "border-gray-200"}`}
            >
              <option value="">— اختر المجموعة —</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            {errors.group_id && <p className="text-red-500 text-xs mt-1">{errors.group_id}</p>}
          </div>

          {/* العنوان */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">عنوان الواجب <span className="text-red-500">*</span></label>
            <input
              value={form.title}
              onChange={e => set("title", e.target.value)}
              placeholder="مثال: حل تمارين الفصل الثالث"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${errors.title ? "border-red-300" : "border-gray-200"}`}
            />
            {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
          </div>

          {/* الوصف */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الوصف (اختياري)</label>
            <textarea
              value={form.description}
              onChange={e => set("description", e.target.value)}
              rows={3}
              placeholder="تفاصيل إضافية عن الواجب..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
            />
          </div>

          {/* التاريخ والدرجة */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">آخر موعد للتسليم <span className="text-red-500">*</span></label>
              <input
                type="datetime-local"
                value={form.due_date}
                onChange={e => set("due_date", e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 ${errors.due_date ? "border-red-300" : "border-gray-200"}`}
              />
              {errors.due_date && <p className="text-red-500 text-xs mt-1">{errors.due_date}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">الدرجة العظمى</label>
              <input
                type="number" min="0"
                value={form.max_score}
                onChange={e => set("max_score", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>

          {/* رفع ملف الواجب */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ملف الواجب (اختياري)
              <span className="text-xs text-gray-400 font-normal mr-1">— PDF، Word، صورة، إلخ (حتى 50MB)</span>
            </label>

            {/* لو في ملف موجود بالتعديل */}
            {isEdit && homework?.original_filename && !removeFile && (
              <div className="flex items-center gap-2 mb-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
                <span className="text-indigo-600 text-sm">📎 {homework.original_filename}</span>
                <button
                  type="button"
                  onClick={() => setRemoveFile(true)}
                  className="mr-auto text-xs text-red-500 hover:text-red-700"
                >
                  حذف الملف
                </button>
              </div>
            )}
            {removeFile && (
              <div className="mb-2 text-xs text-rose-500 bg-rose-50 rounded-lg px-3 py-2 flex items-center justify-between">
                سيتم حذف الملف الحالي
                <button type="button" onClick={() => setRemoveFile(false)} className="text-gray-500 hover:text-gray-700">تراجع</button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.zip,.rar"
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none file:ml-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-sm file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
            {errors.file && <p className="text-red-500 text-xs mt-1">{errors.file}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit" disabled={saving}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium text-sm transition"
            >
              {saving ? "جاري الحفظ..." : isEdit ? "حفظ التعديلات" : "إنشاء الواجب"}
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm">
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── مودال التسليمات والتصحيح ─────────────────────────────────────────────────
function SubmissionsModal({ homework, onClose }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(null);

  useEffect(() => {
    api.get(`/homeworks/${homework.id}/submissions`)
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [homework.id]);

  async function handleGrade(submissionId) {
    if (!grading || grading.submissionId !== submissionId) return;
    try {
      await api.post(`/homeworks/${homework.id}/submissions/${submissionId}/grade`, {
        score: grading.score,
        teacher_notes: grading.notes,
      });
      setData(prev => ({
        ...prev,
        submissions: prev.submissions.map(s =>
          s.submission_id === submissionId
            ? { ...s, status: "graded", score: grading.score, teacher_notes: grading.notes }
            : s
        ),
      }));
      setGrading(null);
    } catch {
      alert("حدث خطأ أثناء التصحيح");
    }
  }

  const submittedCount = data?.submissions?.filter(s => ["submitted", "graded"].includes(s.status)).length ?? 0;
  const total          = data?.submissions?.length ?? 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h3 className="font-bold text-gray-800">{homework.title}</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              آخر تسليم: {formatDate(homework.due_date)} · الدرجة العظمى: {homework.max_score}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400">جاري التحميل...</div>
        ) : (
          <>
            <div className="px-5 py-3 border-b border-gray-50 bg-gray-50 flex gap-4 text-sm text-gray-600">
              <span>إجمالي الطلاب: <strong>{total}</strong></span>
              <span>سلّموا: <strong className="text-emerald-600">{submittedCount}</strong></span>
              <span>لم يسلّموا: <strong className="text-amber-600">{total - submittedCount}</strong></span>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-gray-50">
              {data?.submissions?.map(s => (
                <div key={s.user_id} className="py-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold shrink-0">
                        {s.name?.charAt(0)}
                      </div>
                      <span className="font-medium text-gray-800 text-sm">{s.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.score !== null && s.score !== undefined && (
                        <span className="text-xs text-gray-500">{s.score}/{homework.max_score}</span>
                      )}
                      <Badge status={s.status} />
                    </div>
                  </div>

                  {s.answer_text && (
                    <div className="mb-2 text-xs text-gray-600 bg-gray-50 rounded-lg p-2 border border-gray-100">
                      {s.answer_text}
                    </div>
                  )}
                  {s.has_file && <p className="text-xs text-indigo-600 mb-2">📎 يوجد ملف مرفوع من الطالب</p>}
                  {s.teacher_notes && (
                    <p className="text-xs text-emerald-700 mb-2">💬 ملاحظتك: {s.teacher_notes}</p>
                  )}

                  {["submitted", "graded"].includes(s.status) && (
                    grading?.submissionId === s.submission_id ? (
                      <div className="flex items-center gap-2 mt-2">
                        <input
                          type="number" min="0" max={homework.max_score}
                          value={grading.score}
                          onChange={e => setGrading(g => ({ ...g, score: e.target.value }))}
                          placeholder="الدرجة"
                          className="w-20 border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                        <input
                          type="text"
                          value={grading.notes}
                          onChange={e => setGrading(g => ({ ...g, notes: e.target.value }))}
                          placeholder="ملاحظة (اختياري)"
                          className="flex-1 border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                        />
                        <button onClick={() => handleGrade(s.submission_id)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-sm">
                          حفظ
                        </button>
                        <button onClick={() => setGrading(null)} className="text-gray-400 hover:text-gray-600 text-sm px-2">إلغاء</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setGrading({ submissionId: s.submission_id, score: s.score ?? "", notes: s.teacher_notes ?? "" })}
                        className="mt-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        {s.status === "graded" ? "✏️ تعديل التصحيح" : "🎯 تصحيح الواجب"}
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── الصفحة الرئيسية ──────────────────────────────────────────────────────────
export default function HomeworksPage() {
  const [homeworks, setHomeworks] = useState([]);
  const [groups, setGroups]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [creating, setCreating]   = useState(false);
  const [editing, setEditing]     = useState(null);
  const [viewing, setViewing]     = useState(null);
  const [groupFilter, setGroupFilter] = useState("all");

  function fetchHomeworks() {
    setLoading(true);
    Promise.all([api.get("/homeworks"), api.get("/groups")])
      .then(([hwRes, grRes]) => {
        setHomeworks(hwRes.data ?? []);
        setGroups(grRes.data?.data ?? grRes.data ?? []);
      })
      .catch(() => setError("حدث خطأ أثناء تحميل الواجبات"))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchHomeworks(); }, []);

  async function handleDelete(id) {
    if (!window.confirm("هل أنت متأكد من حذف هذا الواجب؟")) return;
    try {
      await api.delete(`/homeworks/${id}`);
      setHomeworks(prev => prev.filter(h => h.id !== id));
    } catch { alert("فشل الحذف"); }
  }

  async function handleDownload(hw) {
    try {
      const res = await api.get(`/homeworks/${hw.id}/file`, { responseType: "blob" });
      const url = window.URL.createObjectURL(res.data);
      const a   = document.createElement("a");
      a.href     = url;
      a.download = hw.original_filename ?? "homework-file";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
    } catch { alert("تعذر تحميل الملف"); }
  }

  const filtered = useMemo(() => {
    if (groupFilter === "all") return homeworks;
    return homeworks.filter(h => String(h.group?.id) === String(groupFilter));
  }, [homeworks, groupFilter]);

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  if (error)   return <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>;

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">الواجبات الدراسية</h1>
          <p className="text-gray-500 text-sm mt-1">أنشئ واجبات لمجموعاتك وتابع تسليمات الطلاب</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1"
        >
          ➕ واجب جديد
        </button>
      </div>

      <select
        value={groupFilter}
        onChange={e => setGroupFilter(e.target.value)}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
      >
        <option value="all">كل المجموعات</option>
        {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-10 text-center text-gray-400">
          لا توجد واجبات بعد — أنشئ أول واجب لمجموعاتك
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(hw => (
            <div key={hw.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                  👥 {hw.group?.name ?? "—"}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${new Date(hw.due_date) < new Date() ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                  {new Date(hw.due_date) < new Date() ? "⏰ انتهى الموعد" : "🟢 نشط"}
                </span>
              </div>

              <h3 className="font-bold text-gray-800 mb-1">{hw.title}</h3>
              {hw.description && <p className="text-gray-500 text-xs line-clamp-2 mb-3">{hw.description}</p>}

              {/* ملف الواجب */}
              {hw.original_filename && (
                <div className="mb-3 flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
                  <span className="text-indigo-600 text-xs truncate flex-1">📎 {hw.original_filename}</span>
                  <button
                    onClick={() => handleDownload(hw)}
                    className="text-xs text-indigo-700 hover:text-indigo-900 font-medium shrink-0"
                  >
                    تحميل
                  </button>
                </div>
              )}

              <div className="text-xs text-gray-400 space-y-1 border-t border-gray-50 pt-3 mb-4">
                <div>🚨 آخر موعد: <span className="text-gray-600 font-medium">{formatDate(hw.due_date)}</span></div>
                <div>📊 الدرجة العظمى: <span className="text-gray-600 font-medium">{hw.max_score}</span></div>
                <div>📤 التسليمات: <span className="text-gray-600 font-medium">{hw.submissions_count ?? 0}</span></div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => setViewing(hw)} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm font-medium">
                  👁️ التسليمات
                </button>
                <button onClick={() => setEditing(hw)} className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                  ✏️
                </button>
                <button onClick={() => handleDelete(hw.id)} className="px-3 py-2 border border-red-100 rounded-lg text-sm text-red-500 hover:bg-red-50">
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {creating && <HomeworkFormModal groups={groups} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); fetchHomeworks(); }} />}
      {editing  && <HomeworkFormModal homework={editing} groups={groups} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); fetchHomeworks(); }} />}
      {viewing  && <SubmissionsModal homework={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}