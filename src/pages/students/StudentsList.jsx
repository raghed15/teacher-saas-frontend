import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import StudentForm from "./StudentForm";
import StudentImportModal from "./StudentImportModal";
import { usePermissions } from "../../hooks/usePermissions";

function Badge({ children, color = "gray" }) {
  const colors = {
    gray: "bg-gray-100 text-gray-600",
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
  };
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${colors[color]}`}>
      {children}
    </span>
  );
}

function EmptyState({ onAdd, canAdd }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-5xl mb-4">🎓</div>
      <h3 className="text-lg font-semibold text-gray-700 mb-1">لا يوجد طلاب بعد</h3>
      <p className="text-sm text-gray-400 mb-6">ابدأ بإضافة أول طالب في المنصة</p>
      {canAdd && (
        <button
          onClick={onAdd}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
        >
          ➕ إضافة طالب
        </button>
      )}
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-t border-gray-100 animate-pulse">
      {[...Array(6)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

export default function StudentsList() {
  const { can } = usePermissions();

  const [students, setStudents] = useState([]);
  const [educationStages, setEducationStages] = useState([]);
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStage, setFilterStage] = useState("");
  const [filterCenter, setFilterCenter] = useState("");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStage) params.education_stage_id = filterStage;
      if (filterCenter) params.center_id = filterCenter;

      const [studentsRes, stagesRes, centersRes] = await Promise.all([
        api.get("/students", { params }),
        api.get("/education-stages"),
        api.get("/centers"),
      ]);

      if (!mountedRef.current) return;
      setStudents(studentsRes.data.data ?? studentsRes.data);
      setEducationStages(stagesRes.data.data ?? stagesRes.data);
      setCenters(centersRes.data.data ?? centersRes.data);
    } catch (err) {
      console.error("فشل تحميل البيانات:", err);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [filterStage, filterCenter]);

  useEffect(() => {
    setPage(1);
    fetchAll();
  }, [fetchAll]);

  const handleDelete = async (student) => {
    if (!confirm(`تأكيد حذف الطالب "${student.user?.name}"؟`)) return;
    setDeleting(student.id);
    try {
      await api.delete(`/students/${student.id}`);
      await fetchAll();
    } catch {
      alert("فشل حذف الطالب");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = students.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.user?.name?.toLowerCase().includes(q) ||
      s.user?.phone?.toLowerCase().includes(q) ||
      s.parent_phone?.toLowerCase().includes(q) ||
      s.barcode?.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">الطلاب</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {loading ? "جاري التحميل..." : `${filtered.length} طالب`}
          </p>
        </div>
        {can("manage_students") && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowImport(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
            >
              📥 رفع CSV
            </button>
            <button
              onClick={() => { setEditing(null); setShowForm(true); }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
            >
              ➕ إضافة طالب
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="🔍 بحث بالاسم، الهاتف، الباركود..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
        <select
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          <option value="">كل المراحل</option>
          {educationStages.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          value={filterCenter}
          onChange={(e) => setFilterCenter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          <option value="">كل المراكز</option>
          {centers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {(search || filterStage || filterCenter) && (
          <button
            onClick={() => { setSearch(""); setFilterStage(""); setFilterCenter(""); }}
            className="text-sm text-gray-400 hover:text-gray-600 px-2"
          >
            ✕ مسح الفلاتر
          </button>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {!loading && filtered.length === 0 ? (
          <EmptyState
            canAdd={can("manage_students")}
            onAdd={() => { setEditing(null); setShowForm(true); }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الاسم</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الهاتف</th>
                  <th className="px-4 py-3 font-medium text-gray-500">ولي الأمر</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المرحلة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المراكز</th>
                  <th className="px-4 py-3 font-medium text-gray-500">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                  : paginated.map((s, idx) => (
                      <tr key={s.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-400 text-xs">{(page - 1) * PER_PAGE + idx + 1}</td>
                        <td className="px-4 py-3">
                          <Link to={`/students/${s.id}`} className="font-medium text-gray-800 hover:text-indigo-600 transition-colors">
                            {s.user?.name || "—"}
                          </Link>
                          {s.barcode && <p className="text-xs text-gray-400 mt-0.5">{s.barcode}</p>}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{s.user?.phone || "—"}</td>
                        <td className="px-4 py-3">
                          <p className="text-gray-600">{s.parent_phone || "—"}</p>
                          {s.parent_name && <p className="text-xs text-gray-400">{s.parent_name}</p>}
                        </td>
                        <td className="px-4 py-3">
                          {s.educationStage
                            ? <Badge color="indigo">{s.educationStage.name}</Badge>
                            : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {s.centers?.length > 0
                              ? s.centers.map((c) => <Badge key={c.id} color="emerald">{c.name}</Badge>)
                              : <span className="text-gray-300">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Link to={`/students/${s.id}`} className="text-gray-400 hover:text-indigo-600 text-xs font-medium transition-colors">
                              عرض
                            </Link>
                            {can("manage_students") && (
                              <button
                                onClick={() => { setEditing(s); setShowForm(true); }}
                                className="text-gray-400 hover:text-amber-600 text-xs font-medium transition-colors"
                              >
                                تعديل
                              </button>
                            )}
                            {can("manage_students") && (
                              <button
                                onClick={() => handleDelete(s)}
                                disabled={deleting === s.id}
                                className="text-gray-400 hover:text-red-600 text-xs font-medium transition-colors disabled:opacity-40"
                              >
                                {deleting === s.id ? "..." : "حذف"}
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
        <StudentForm
          student={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchAll(); }}
        />
      )}

      {showImport && (
        <StudentImportModal
          onClose={() => setShowImport(false)}
          onSaved={() => { setShowImport(false); fetchAll(); }}
        />
      )}
    </div>
  );
}