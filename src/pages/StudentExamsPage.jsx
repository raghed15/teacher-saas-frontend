import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
}

function Badge({ children, color = "gray" }) {
  const colors = {
    gray: "bg-gray-100 text-gray-600",
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    emerald: "bg-emerald-100 text-emerald-700",
    blue: "bg-blue-100 text-blue-700",
  };
  return <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${colors[color]}`}>{children}</span>;
}

const STATUS_LABELS = {
  pass: { label: "ناجح", color: "green" },
  fail: { label: "راسب", color: "red" },
  absent: { label: "غائب", color: "gray" },
};

const STATUS_ICON = {
  pass: "✅",
  fail: "❌",
  absent: "🚫",
};

function pct(score, maxScore) {
  if (score === null || score === undefined || !maxScore) return null;
  return Math.round((Number(score) / Number(maxScore)) * 100);
}

function pctColorFor(p) {
  if (p === null) return "gray";
  return p >= 80 ? "green" : p >= 60 ? "amber" : "red";
}

// نافذة تفاصيل الامتحان
function ExamDetailModal({ result, onClose }) {
  if (!result) return null;
  const exam = result.exam;
  const p = pct(result.score, exam?.max_score);
  const statusInfo = STATUS_LABELS[result.status] ?? { label: result.status, color: "gray" };
  const passScore = exam?.min_passing_score;
  const diff =
    result.score !== null && result.score !== undefined && passScore !== null && passScore !== undefined
      ? Number(result.score) - Number(passScore)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-lg border border-gray-100 w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-800">{exam?.name ?? "—"}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{formatDate(exam?.date)}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">الحالة</span>
            <Badge color={statusInfo.color}>{statusInfo.label}</Badge>
          </div>

          {exam?.group && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">المجموعة</span>
              <Badge color="emerald">{exam.group.name}</Badge>
            </div>
          )}

          {exam?.lesson && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">الدرس</span>
              <Badge color="blue">{exam.lesson.name}</Badge>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">الدرجة</span>
            <span className="font-semibold text-gray-800">
              {result.score ?? "—"} / {exam?.max_score ?? "—"}
            </span>
          </div>

          {p !== null && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">النسبة</span>
              <Badge color={pctColorFor(p)}>{p}%</Badge>
            </div>
          )}

          {passScore !== null && passScore !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">الحد الأدنى للنجاح</span>
              <span className="text-sm text-gray-700">{passScore}</span>
            </div>
          )}

          {diff !== null && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">الفرق عن حد النجاح</span>
              <span className={`text-sm font-medium ${diff >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {diff >= 0 ? "+" : ""}
                {diff}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">إشعار واتساب</span>
            <span className="text-sm text-gray-700">{result.whatsapp_sent ? "تم الإرسال ✅" : "لم يُرسل"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudentExamsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/student/exam-results")
      .then((res) => {
        if (active) setResults(res.data || []);
      })
      .catch(() => {
        if (active) setError("حدث خطأ أثناء تحميل درجاتك");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return results.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const name = r.exam?.name?.toLowerCase() ?? "";
        const group = r.exam?.group?.name?.toLowerCase() ?? "";
        if (!name.includes(q) && !group.includes(q)) return false;
      }
      return true;
    });
  }, [results, search, statusFilter]);

  // تجميع النتائج حسب المجموعة، بنفس منطق صفحة الملفات
  const grouped = useMemo(() => {
    const map = {};
    filtered.forEach((r) => {
      const groupId = r.exam?.group?.id ?? "بدون مجموعة";
      const groupName = r.exam?.group?.name ?? "بدون مجموعة";
      if (!map[groupId]) map[groupId] = { name: groupName, items: [] };
      map[groupId].items.push(r);
    });
    return map;
  }, [filtered]);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  }
  if (error) {
    return <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>;
  }

  const passCount = results.filter((r) => r.status === "pass").length;
  const failCount = results.filter((r) => r.status === "fail").length;
  const absentCount = results.filter((r) => r.status === "absent").length;

  const gradedResults = results.filter((r) => pct(r.score, r.exam?.max_score) !== null);
  const avgPct = gradedResults.length
    ? Math.round(gradedResults.reduce((sum, r) => sum + pct(r.score, r.exam?.max_score), 0) / gradedResults.length)
    : null;

  const groupIds = Object.keys(grouped);

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">امتحاناتي ودرجاتي</h1>
        <p className="text-gray-500 text-sm mt-1">نتائج كل الامتحانات التي خضت لها</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-emerald-50 text-emerald-600">✅</div>
          <div>
            <p className="text-sm text-gray-500">ناجح</p>
            <p className="text-xl font-bold text-gray-800">{passCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-red-50 text-red-600">❌</div>
          <div>
            <p className="text-sm text-gray-500">راسب</p>
            <p className="text-xl font-bold text-gray-800">{failCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-gray-50 text-gray-500">🚫</div>
          <div>
            <p className="text-sm text-gray-500">غائب</p>
            <p className="text-xl font-bold text-gray-800">{absentCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 bg-blue-50 text-blue-600">📊</div>
          <div>
            <p className="text-sm text-gray-500">متوسط النسبة</p>
            <p className="text-xl font-bold text-gray-800">{avgPct !== null ? `${avgPct}%` : "—"}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الامتحان أو المجموعة..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
        >
          <option value="all">كل الحالات</option>
          <option value="pass">ناجح</option>
          <option value="fail">راسب</option>
          <option value="absent">غائب</option>
        </select>
      </div>

      {/* ─── عرض النتائج كبطاقات مجمّعة حسب المجموعة، بنفس تصميم صفحة الملفات ─── */}
      {results.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد نتائج امتحانات بعد
        </div>
      ) : groupIds.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد نتائج مطابقة لبحثك
        </div>
      ) : (
        groupIds.map((groupId) => {
          const group = grouped[groupId];
          return (
            <div key={groupId} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-800 mb-4">{group.name}</h2>
              <ul className="divide-y divide-gray-50">
                {group.items.map((r) => {
                  const exam = r.exam;
                  const p = pct(r.score, exam?.max_score);
                  const statusInfo = STATUS_LABELS[r.status] ?? { label: r.status, color: "gray" };
                  return (
                    <li key={r.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl shrink-0">{STATUS_ICON[r.status] || "📝"}</span>
                        <div className="min-w-0">
                          <p className="text-gray-800 font-medium truncate">{exam?.name ?? "—"}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {formatDate(exam?.date)} · {r.score ?? "—"} / {exam?.max_score ?? "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {p !== null && <Badge color={pctColorFor(p)}>{p}%</Badge>}
                        <Badge color={statusInfo.color}>{statusInfo.label}</Badge>
                        <button
                          onClick={() => setSelected(r)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                        >
                          👁️ عرض
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}

      <ExamDetailModal result={selected} onClose={() => setSelected(null)} />
    </div>
  );
}