import { useEffect, useState, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import GroupForm from "./GroupForm";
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

function EmptyState({ onAdd, canAdd }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="text-5xl mb-4">👥</div>
      <h3 className="text-lg font-semibold text-gray-700 mb-1">لا توجد مجموعات بعد</h3>
      <p className="text-sm text-gray-400 mb-6">ابدأ بإنشاء أول مجموعة دراسية</p>
      {canAdd && (
        <button onClick={onAdd} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium">
          ➕ إضافة مجموعة
        </button>
      )}
    </div>
  );
}

const DAYS_AR = { sun: "أحد", mon: "إثنين", tue: "ثلاثاء", wed: "أربعاء", thu: "خميس", fri: "جمعة", sat: "سبت" };

function ScheduleBadges({ schedule }) {
  if (!schedule || schedule.length === 0) return <span className="text-gray-300 text-xs">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {schedule.map((s, i) => (
        <span key={i} className="text-xs bg-sky-50 text-sky-600 px-1.5 py-0.5 rounded">
          {DAYS_AR[s.day] ?? s.day} {s.time ?? ""}
        </span>
      ))}
    </div>
  );
}

const PER_PAGE = 10;

export default function GroupsList() {
  const { can } = usePermissions();

  const [groups, setGroups] = useState([]);
  const [centers, setCenters] = useState([]);
  const [stages, setStages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState("");
  const [filterCenter, setFilterCenter] = useState("");
  const [filterStage, setFilterStage] = useState("");
  const [page, setPage] = useState(1);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [groupsRes, centersRes, stagesRes] = await Promise.all([
        api.get("/groups"),
        api.get("/centers"),
        api.get("/education-stages"),
      ]);
      if (!mountedRef.current) return;
      setGroups(groupsRes.data.data ?? groupsRes.data);
      setCenters(centersRes.data.data ?? centersRes.data);
      setStages(stagesRes.data.data ?? stagesRes.data);
    } catch (err) {
      console.error("فشل تحميل البيانات:", err);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleDelete = async (group) => {
    if (!confirm(`تأكيد حذف المجموعة "${group.name}"؟`)) return;
    setDeleting(group.id);
    try {
      await api.delete(`/groups/${group.id}`);
      await fetchAll();
    } catch {
      alert("فشل حذف المجموعة");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = groups.filter((g) => {
    const q = search.toLowerCase();
    const matchSearch = !search || g.name?.toLowerCase().includes(q) || g.center?.name?.toLowerCase().includes(q);
    const matchCenter = !filterCenter || String(g.center_id) === filterCenter;
    const matchStage = !filterStage || String(g.education_stage_id) === filterStage;
    return matchSearch && matchCenter && matchStage;
  });

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">المجموعات</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {loading ? "جاري التحميل..." : `${filtered.length} مجموعة`}
          </p>
        </div>
        {can("manage_groups") && (
          <button
            onClick={() => { setEditing(null); setShowForm(true); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            ➕ إضافة مجموعة
          </button>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="🔍 بحث باسم المجموعة أو المركز..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <select value={filterCenter} onChange={(e) => { setFilterCenter(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
          <option value="">كل المراكز</option>
          {centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filterStage} onChange={(e) => { setFilterStage(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
          <option value="">كل المراحل</option>
          {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        {(search || filterCenter || filterStage) && (
          <button onClick={() => { setSearch(""); setFilterCenter(""); setFilterStage(""); setPage(1); }}
            className="text-sm text-gray-400 hover:text-gray-600 px-2">✕ مسح</button>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {!loading && filtered.length === 0 ? (
          <EmptyState canAdd={can("manage_groups")} onAdd={() => { setEditing(null); setShowForm(true); }} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">اسم المجموعة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المركز</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المرحلة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الجدول</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الطلاب</th>
                  <th className="px-4 py-3 font-medium text-gray-500">السعر الشهري</th>
                  <th className="px-4 py-3 font-medium text-gray-500">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                  : paginated.map((g, idx) => (
                      <tr key={g.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-gray-400 text-xs">{(page - 1) * PER_PAGE + idx + 1}</td>
                        <td className="px-4 py-3">
                          <Link to={`/groups/${g.id}`} className="font-medium text-gray-800 hover:text-indigo-600 transition-colors">
                            {g.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          {g.center ? <Badge color="emerald">{g.center.name}</Badge> : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          {g.educationStage ? <Badge color="indigo">{g.educationStage.name}</Badge> : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3"><ScheduleBadges schedule={g.schedule} /></td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-gray-700">{g.students_count ?? 0}</span>
                          <span className="text-gray-400 text-xs mr-1">طالب</span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-700">
                          {Number(g.monthly_price || 0).toLocaleString("ar-EG")} د.أ
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Link to={`/groups/${g.id}`} className="text-gray-400 hover:text-indigo-600 text-xs font-medium transition-colors">عرض</Link>
                            {can("manage_groups") && (
                              <button onClick={() => { setEditing(g); setShowForm(true); }}
                                className="text-gray-400 hover:text-amber-600 text-xs font-medium transition-colors">تعديل</button>
                            )}
                            {can("manage_groups") && (
                              <button onClick={() => handleDelete(g)} disabled={deleting === g.id}
                                className="text-gray-400 hover:text-red-600 text-xs font-medium transition-colors disabled:opacity-40">
                                {deleting === g.id ? "..." : "حذف"}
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
        <GroupForm
          group={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchAll(); }}
        />
      )}
    </div>
  );
}