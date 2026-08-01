import { useEffect, useMemo, useState, useRef } from "react";
import api from "../api/axios";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", {
    year: "numeric", month: "long", day: "numeric",
  });
}

const STATUS_CONFIG = {
  pending:   { label: "مطلوب تسليمه", icon: "⏳", color: "bg-amber-100 text-amber-700" },
  submitted: { label: "تم التسليم",   icon: "📤", color: "bg-blue-100 text-blue-700" },
  graded:    { label: "تم التصحيح",   icon: "🎯", color: "bg-emerald-100 text-emerald-700" },
  late:      { label: "فات الموعد",   icon: "⏰", color: "bg-rose-100 text-rose-700" },
};

function Badge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, icon: "❓", color: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
}

// ═══════════════════════════ مودال التسليم ═══════════════════════════
function SubmitModal({ homework, onClose, onSubmitted }) {
  const [answerText, setAnswerText] = useState(homework.submission?.answer_text || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const isResubmit = !!homework.submission;
  const alreadyHasFile = homework.submission?.has_file;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const file = fileInputRef.current?.files?.[0];
    if (!answerText.trim() && !file) {
      setError("لازم تكتب إجابة نصية أو ترفع ملف على الأقل.");
      return;
    }

    const formData = new FormData();
    if (answerText.trim()) formData.append("answer_text", answerText);
    if (file) formData.append("file", file);

    setSaving(true);
    try {
      await api.post(`/student/homeworks/${homework.id}/submit`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onSubmitted();
    } catch (err) {
      setError(err.response?.data?.message || "حدث خطأ أثناء تسليم الواجب.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-lg text-gray-800">
            {isResubmit ? "تعديل التسليم" : "تسليم الواجب"}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <p className="text-sm text-gray-500 mb-4">{homework.title}</p>

        {isResubmit && (
          <div className="bg-blue-50 text-blue-700 text-xs rounded-lg p-3 mb-4">
            سبق وسلّمت هذا الواجب{alreadyHasFile ? " (يوجد ملف مرفوع)" : ""}. التسليم الجديد رح يستبدل القديم.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">إجابتك النصية (اختياري)</label>
            <textarea
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              rows={5}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              placeholder="اكتب إجابتك هون..."
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1">
              أو ارفع ملف (اختياري{alreadyHasFile ? " — رفع ملف جديد بيستبدل القديم" : ""})
            </label>
            <input ref={fileInputRef} type="file" className="w-full text-sm" />
          </div>

          {error && <p className="text-rose-500 text-xs">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium transition"
            >
              {saving ? "جاري التسليم..." : isResubmit ? "حفظ التعديل" : "تسليم الواجب"}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function StudentHomeworksPage() {
  const [homeworks, setHomeworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [submittingFor, setSubmittingFor] = useState(null); // homework object
  const [downloadingId, setDownloadingId] = useState(null);

  function fetchHomeworks() {
    setLoading(true);
    api.get("/student/homeworks")
      .then((res) => setHomeworks(res.data ?? []))
      .catch(() => setError("حدث خطأ أثناء تحميل الواجبات الدراسية"))
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchHomeworks(); }, []);

  // تحميل ملف الواجب اللي رفعه الأستاذ
  async function handleDownloadTeacherFile(hw) {
    setDownloadingId(hw.id);
    try {
      const res = await api.get(`/homeworks/${hw.id}/file`, { responseType: "blob" });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = hw.teacher_filename ?? "homework-file";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
    } catch {
      alert("تعذر تحميل الملف، تأكد إنك مسجل بهذه المجموعة");
    } finally {
      setDownloadingId(null);
    }
  }

  const stats = useMemo(() => {
    const total     = homeworks.length;
    const pending   = homeworks.filter((h) => h.status === "pending").length;
    const submitted = homeworks.filter((h) => h.status === "submitted").length;
    const graded    = homeworks.filter((h) => h.status === "graded").length;
    return { total, pending, submitted, graded };
  }, [homeworks]);

  const filteredHomeworks = useMemo(() => {
    return homeworks.filter((h) => {
      if (statusFilter !== "all" && h.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const title = h.title?.toLowerCase() ?? "";
        const group = h.group?.name?.toLowerCase() ?? "";
        if (!title.includes(q) && !group.includes(q)) return false;
      }
      return true;
    });
  }, [homeworks, statusFilter, search]);

  function handleSubmitted() {
    setSubmittingFor(null);
    fetchHomeworks();
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-400">جاري تحميل مركز الواجبات...</div>
  );
  if (error) return (
    <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>
  );

  return (
    <div className="space-y-6" dir="rtl">

      <div>
        <h1 className="text-2xl font-bold text-gray-800">مركز الواجبات والمهام</h1>
        <p className="text-gray-500 text-sm mt-1">تابع واجباتك المطلوبة، سلم حلولك أولاً بأول، واطلع على تقييم الأستاذ</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-indigo-50 text-indigo-600">📚</div>
          <div>
            <p className="text-sm text-gray-500">إجمالي الواجبات</p>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
        </div>
        <StatCard label="مطلوب تسليمه" value={stats.pending} icon="⏳" color="bg-amber-50 text-amber-600" />
        <StatCard label="قيد المراجعة" value={stats.submitted} icon="📤" color="bg-blue-50 text-blue-600" />
        <StatCard label="تم التصحيح" value={stats.graded} icon="🎯" color="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الواجب أو المجموعة..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">كل الحالات</option>
          <option value="pending">مطلوب تسليمه</option>
          <option value="submitted">تم التسليم</option>
          <option value="graded">تم التصحيح</option>
          <option value="late">فات الموعد</option>
        </select>
      </div>

      {filteredHomeworks.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          📝 لا توجد واجبات مطابقة لخيارات البحث الحالية
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHomeworks.map((hw) => (
            <div key={hw.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col justify-between hover:border-gray-200 transition-all">
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                    👥 {hw.group?.name ?? "عام"}
                  </span>
                  <Badge status={hw.status} />
                </div>

                <h3 className="font-bold text-gray-800 text-base mb-1">{hw.title}</h3>
                {hw.description && (
                  <p className="text-gray-500 text-xs line-clamp-2 mb-3">{hw.description}</p>
                )}

                {/* ملف الواجب اللي رفعه الأستاذ */}
                {hw.has_teacher_file && (
                  <div className="mb-3 flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
                    <span className="text-indigo-600 text-xs truncate flex-1">
                      📎 {hw.teacher_filename ?? "ملف الواجب"}
                    </span>
                    <button
                      onClick={() => handleDownloadTeacherFile(hw)}
                      disabled={downloadingId === hw.id}
                      className="text-xs text-indigo-700 hover:text-indigo-900 font-medium shrink-0 disabled:opacity-50"
                    >
                      {downloadingId === hw.id ? "جاري التحميل..." : "⬇️ تحميل"}
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-xs text-gray-400 border-t border-gray-50 pt-3">
                  <div className="flex items-center gap-1">
                    📅 <span className="font-medium text-gray-500">تاريخ النشر:</span> {formatDate(hw.created_at)}
                  </div>
                  <div className="flex items-center gap-1">
                    🚨 <span className="font-medium text-gray-500">آخر موعد للتسليم:</span>
                    <span className={hw.status === "pending" ? "text-rose-500 font-semibold" : ""}>
                      {formatDate(hw.due_date)}
                    </span>
                  </div>
                  {hw.submission?.submitted_at && (
                    <div className="flex items-center gap-1">
                      📤 <span className="font-medium text-gray-500">وقت التسليم:</span> {formatDate(hw.submission.submitted_at)}
                    </div>
                  )}
                </div>

                {hw.status === "graded" && (
                  <div className="mt-3 p-3 bg-emerald-50/50 rounded-lg border border-emerald-100/50">
                    <div className="flex justify-between items-center text-xs font-bold text-emerald-800 mb-1">
                      <span>🎯 درجة الواجب:</span>
                      <span className="text-sm bg-emerald-100 px-2 py-0.5 rounded text-emerald-700">
                        {hw.score} / {hw.max_score}
                      </span>
                    </div>
                    {hw.teacher_notes && (
                      <p className="text-xs text-emerald-700 mt-1">
                        💬 <span className="font-medium">ملاحظة الأستاذ:</span> {hw.teacher_notes}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between gap-2">
                {hw.status === "graded" ? (
                  <div className="w-full text-center text-xs text-gray-400 py-2 bg-gray-50 rounded-lg">
                    🔒 تم التصحيح، لا يمكن التعديل
                  </div>
                ) : (
                  <button
                    onClick={() => setSubmittingFor(hw)}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-lg transition-colors shadow-sm text-center"
                  >
                    {hw.status === "submitted" ? "✏️ تعديل التسليم" : "📤 تسليم الواجب الآن"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {submittingFor && (
        <SubmitModal
          homework={submittingFor}
          onClose={() => setSubmittingFor(null)}
          onSubmitted={handleSubmitted}
        />
      )}
    </div>
  );
}