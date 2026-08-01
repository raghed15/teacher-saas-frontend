import { useEffect, useState, useCallback, useRef } from "react";
import api from "../../api/axios";
import { usePermissions } from "../../hooks/usePermissions";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
}

function Badge({ children, color = "gray" }) {
  const colors = {
    gray:    "bg-gray-100 text-gray-600",
    indigo:  "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber:   "bg-amber-100 text-amber-700",
    red:     "bg-red-100 text-red-700",
    green:   "bg-green-100 text-green-700",
    sky:     "bg-sky-100 text-sky-700",
  };
  return <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${colors[color]}`}>{children}</span>;
}

function SkeletonRow({ cols = 6 }) {
  return (
    <tr className="border-t border-gray-100 animate-pulse">
      {[...Array(cols)].map((_, i) => (
        <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded w-3/4" /></td>
      ))}
    </tr>
  );
}

function ExamForm({ exam, groups, onClose, onSaved }) {
  const [form, setForm] = useState({
    name:              exam?.name              ?? "",
    max_score:         exam?.max_score         ?? 100,
    min_passing_score: exam?.min_passing_score ?? 50,
    date:              exam?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    group_id:          exam?.group_id          ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name || !form.date) { setError("اسم الامتحان والتاريخ مطلوبان"); return; }
    setSaving(true); setError("");
    try {
      const payload = { ...form, group_id: form.group_id || null, max_score: Number(form.max_score), min_passing_score: Number(form.min_passing_score) };
      if (exam?.id) await api.put(`/exams/${exam.id}`, payload);
      else          await api.post("/exams", payload);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">{exam ? "تعديل الامتحان" : "إضافة امتحان"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">اسم الامتحان *</label>
            <input value={form.name} onChange={(e) => set("name", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              placeholder="مثال: امتحان الوحدة الأولى" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">الدرجة الكاملة *</label>
              <input type="number" min={1} value={form.max_score} onChange={(e) => set("max_score", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">درجة النجاح *</label>
              <input type="number" min={0} value={form.min_passing_score} onChange={(e) => set("min_passing_score", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">التاريخ *</label>
            <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">المجموعة (اختياري)</label>
            <select value={form.group_id} onChange={(e) => set("group_id", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
              <option value="">— بدون مجموعة —</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50">إلغاء</button>
          <button onClick={handleSubmit} disabled={saving}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50">
            {saving ? "جاري الحفظ..." : "حفظ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ResultsModal({ exam, canEdit, onClose, onSaved }) {
  const [students,     setStudents]     = useState([]);
  const [results,      setResults]      = useState({});
  const [loading,      setLoading]      = useState(true);
  const [saving,       setSaving]       = useState(false);
  const [sendWhatsapp, setSendWhatsapp] = useState(false);
  const [saved,        setSaved]        = useState(false);
  const [error,        setError]        = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [groupRes, resultsRes] = await Promise.all([
          exam.group_id ? api.get(`/groups/${exam.group_id}`) : Promise.resolve({ data: { students: [] } }),
          api.get("/exam-results", { params: { exam_id: exam.id } }),
        ]);
        const studs = groupRes.data.students ?? [];
        setStudents(studs);
        const map = {};
        studs.forEach((s) => { map[s.id] = { score: "", status: "pass" }; });
        (resultsRes.data ?? []).forEach((r) => { map[r.student_id] = { score: r.score ?? "", status: r.status ?? "pass" }; });
        setResults(map);
      } catch {
        setError("فشل تحميل البيانات");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [exam]);

  const setField = (studentId, field, value) => {
    setResults((prev) => ({ ...prev, [studentId]: { ...prev[studentId], [field]: value } }));
  };

  const handleScoreChange = (studentId, score) => {
    const num = Number(score);
    let status = "pass";
    if (score === "" || isNaN(num)) status = "absent";
    else if (num < Number(exam.min_passing_score)) status = "fail";
    setResults((prev) => ({ ...prev, [studentId]: { score, status } }));
  };

  const handleSave = async () => {
    setSaving(true); setSaved(false); setError("");
    try {
      const payload = students
        .filter((s) => results[s.id]?.score !== "")
        .map((s) => ({ student_id: s.id, score: Number(results[s.id].score), status: results[s.id].status }));
      if (payload.length === 0) { setError("أدخل درجة طالب واحد على الأقل"); setSaving(false); return; }
      await api.post("/exam-results", { exam_id: exam.id, results: payload, send_whatsapp: sendWhatsapp });
      setSaved(true);
      setTimeout(() => { setSaved(false); onSaved(); }, 1500);
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل حفظ النتائج");
    } finally {
      setSaving(false);
    }
  };

  const pct = (score) => {
    if (score === "" || isNaN(Number(score))) return null;
    return Math.round((Number(score) / Number(exam.max_score)) * 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-gray-800">{exam.name}</h2>
            <p className="text-xs text-gray-400 mt-0.5">درجة النجاح: {exam.min_passing_score} / {exam.max_score}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">جاري التحميل...</div>
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-gray-500 font-medium">لا يوجد طلاب</p>
              <p className="text-sm text-gray-400 mt-1">هذا الامتحان غير مرتبط بمجموعة أو المجموعة فارغة</p>
            </div>
          ) : (
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الطالب</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الدرجة / {exam.max_score}</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">النسبة</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, idx) => {
                  const r = results[s.id] ?? { score: "", status: "pass" };
                  const p = pct(r.score);
                  const col = p === null ? "gray" : p >= 80 ? "green" : p >= 60 ? "amber" : "red";
                  return (
                    <tr key={s.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-400 text-xs">{idx + 1}</td>
                      <td className="px-4 py-2 font-medium text-gray-800">{s.user?.name ?? "—"}</td>
                      <td className="px-4 py-2">
                        {canEdit ? (
                          <input type="number" min={0} max={exam.max_score} value={r.score}
                            onChange={(e) => handleScoreChange(s.id, e.target.value)}
                            placeholder="—"
                            className="w-24 border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 text-center" />
                        ) : (
                          <span className="font-medium text-gray-700">{r.score || "—"}</span>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        {canEdit ? (
                          <select value={r.status} onChange={(e) => setField(s.id, "status", e.target.value)}
                            className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none bg-white">
                            <option value="pass">ناجح</option>
                            <option value="fail">راسب</option>
                            <option value="absent">غائب</option>
                          </select>
                        ) : (
                          <Badge color={r.status === "pass" ? "green" : r.status === "fail" ? "red" : "gray"}>
                            {r.status === "pass" ? "ناجح" : r.status === "fail" ? "راسب" : "غائب"}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        {p !== null ? <Badge color={col}>{p}%</Badge> : <span className="text-gray-300">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div className="p-4 border-t border-gray-100 flex items-center gap-4">
          {canEdit && (
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
              <input type="checkbox" checked={sendWhatsapp} onChange={(e) => setSendWhatsapp(e.target.checked)}
                className="w-4 h-4 accent-indigo-600" />
              إرسال واتساب للنتائج
            </label>
          )}
          <div className="flex-1" />
          {error && <p className="text-red-500 text-xs">{error}</p>}
          {saved  && <p className="text-emerald-600 text-xs font-medium">✓ تم الحفظ</p>}
          <button onClick={onClose} className="border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">إغلاق</button>
          {canEdit && (
            <button onClick={handleSave} disabled={saving || students.length === 0}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50">
              {saving ? "جاري الحفظ..." : "حفظ النتائج"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const PER_PAGE = 10;

export default function ExamsPage() {
  const { can } = usePermissions();

  const [exams,       setExams]       = useState([]);
  const [groups,      setGroups]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showForm,    setShowForm]    = useState(false);
  const [editing,     setEditing]     = useState(null);
  const [deleting,    setDeleting]    = useState(null);
  const [scoring,     setScoring]     = useState(null);
  const [search,      setSearch]      = useState("");
  const [filterGroup, setFilterGroup] = useState("");
  const [page,        setPage]        = useState(1);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [examsRes, groupsRes] = await Promise.all([api.get("/exams"), api.get("/groups")]);
      if (!mountedRef.current) return;
      setExams(examsRes.data.data ?? examsRes.data);
      setGroups(groupsRes.data.data ?? groupsRes.data);
    } catch {
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleDelete = async (exam) => {
    if (!confirm(`تأكيد حذف الامتحان "${exam.name}"؟`)) return;
    setDeleting(exam.id);
    try {
      await api.delete(`/exams/${exam.id}`);
      await fetchAll();
    } catch {
      alert("فشل حذف الامتحان");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = exams.filter((e) => {
    const q = search.toLowerCase();
    const matchSearch = !search || e.name?.toLowerCase().includes(q) || e.group?.name?.toLowerCase().includes(q);
    const matchGroup  = !filterGroup || String(e.group_id) === filterGroup;
    return matchSearch && matchGroup;
  });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">الامتحانات</h1>
          <p className="text-sm text-gray-500 mt-0.5">{loading ? "جاري التحميل..." : `${filtered.length} امتحان`}</p>
        </div>
        {can("manage_exams") && (
          <button onClick={() => { setEditing(null); setShowForm(true); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
            ➕ إضافة امتحان
          </button>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap gap-3">
        <input type="text" placeholder="🔍 بحث باسم الامتحان أو المجموعة..."
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        <select value={filterGroup} onChange={(e) => { setFilterGroup(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
          <option value="">كل المجموعات</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        {(search || filterGroup) && (
          <button onClick={() => { setSearch(""); setFilterGroup(""); setPage(1); }}
            className="text-sm text-gray-400 hover:text-gray-600 px-2">✕ مسح</button>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {!loading && filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-lg font-semibold text-gray-700 mb-1">لا توجد امتحانات</h3>
            {can("manage_exams") && (
              <button onClick={() => { setEditing(null); setShowForm(true); }}
                className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium">
                ➕ إضافة امتحان
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الامتحان</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المجموعة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">التاريخ</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الدرجة الكاملة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">درجة النجاح</th>
                  <th className="px-4 py-3 font-medium text-gray-500">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                  : paginated.map((exam, idx) => (
                    <tr key={exam.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400 text-xs">{(page - 1) * PER_PAGE + idx + 1}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{exam.name}</td>
                      <td className="px-4 py-3">
                        {exam.group ? <Badge color="emerald">{exam.group.name}</Badge> : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(exam.date)}</td>
                      <td className="px-4 py-3 font-medium text-gray-700">{exam.max_score}</td>
                      <td className="px-4 py-3"><Badge color="amber">{exam.min_passing_score}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {/* النتائج: العرض للكل، التعديل يحتاج صلاحية */}
                          <button onClick={() => setScoring(exam)}
                            className="text-gray-400 hover:text-indigo-600 text-xs font-medium transition-colors">
                            📊 النتائج
                          </button>
                          {can("manage_exams") && (
                            <button onClick={() => { setEditing(exam); setShowForm(true); }}
                              className="text-gray-400 hover:text-amber-600 text-xs font-medium transition-colors">
                              تعديل
                            </button>
                          )}
                          {can("manage_exams") && (
                            <button onClick={() => handleDelete(exam)} disabled={deleting === exam.id}
                              className="text-gray-400 hover:text-red-600 text-xs font-medium transition-colors disabled:opacity-40">
                              {deleting === exam.id ? "..." : "حذف"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} من {filtered.length}
            </p>
            <div className="flex gap-1">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40">السابق</button>
              {[...Array(totalPages)].map((_, i) => (
                <button key={i} onClick={() => setPage(i + 1)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${page === i + 1 ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                  {i + 1}
                </button>
              ))}
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40">التالي</button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <ExamForm exam={editing} groups={groups}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchAll(); }} />
      )}
      {scoring && (
        <ResultsModal exam={scoring} canEdit={can("manage_exams")}
          onClose={() => setScoring(null)}
          onSaved={() => { setScoring(null); fetchAll(); }} />
      )}
    </div>
  );
}