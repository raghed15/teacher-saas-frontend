import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", {
    year: "numeric", month: "long", day: "numeric",
  });
}

const STATUS_CONFIG = {
  present: { label: "حاضر",  icon: "✅", color: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" },
  absent:  { label: "غائب",  icon: "❌", color: "bg-rose-100 text-rose-700",       bar: "bg-rose-500"    },
  late:    { label: "متأخر", icon: "⏰", color: "bg-amber-100 text-amber-700",     bar: "bg-amber-500"   },
  excused: { label: "معفى",  icon: "📝", color: "bg-sky-100 text-sky-700",         bar: "bg-sky-500"     },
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

export default function StudentAttendancePage() {
  const [records, setRecords]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch]         = useState("");

  useEffect(() => {
    let active = true;
    api.get("/student/attendance")
      .then((res) => { if (active) setRecords(res.data ?? []); })
      .catch(() => { if (active) setError("حدث خطأ أثناء تحميل سجل الحضور"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // ─── إحصائيات ───────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total   = records.length;
    const present = records.filter((r) => r.status === "present").length;
    const absent  = records.filter((r) => r.status === "absent").length;
    const late    = records.filter((r) => r.status === "late").length;
    const excused = records.filter((r) => r.status === "excused").length;
    const rate    = total === 0 ? 0 : Math.round((present / total) * 100);
    return { total, present, absent, late, excused, rate };
  }, [records]);

  // ─── قوائم الفلترة ──────────────────────────────────────────────────────────
  const groups = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      if (r.group) map[r.group.id] = r.group.name;
    });
    return Object.entries(map); // [[id, name], ...]
  }, [records]);

  // ─── تصفية + تجميع حسب المجموعة ────────────────────────────────────────────
  const grouped = useMemo(() => {
    const filtered = records.filter((r) => {
      if (groupFilter !== "all" && String(r.group?.id) !== groupFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const lesson = r.lesson?.name?.toLowerCase() ?? "";
        const date   = r.date ?? "";
        if (!lesson.includes(q) && !date.includes(q)) return false;
      }
      return true;
    });

    const map = {};
    filtered.forEach((r) => {
      const gid   = r.group?.id ?? "other";
      const gname = r.group?.name ?? "بدون مجموعة";
      if (!map[gid]) map[gid] = { name: gname, items: [] };
      map[gid].items.push(r);
    });
    return map;
  }, [records, groupFilter, statusFilter, search]);

  // ─── نسبة حضور لكل مجموعة ───────────────────────────────────────────────────
  function groupRate(items) {
    const total   = items.length;
    const present = items.filter((r) => r.status === "present").length;
    return total === 0 ? 0 : Math.round((present / total) * 100);
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>
  );
  if (error) return (
    <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>
  );

  const groupIds = Object.keys(grouped);

  return (
    <div className="space-y-6" dir="rtl">

      {/* ─── Header ─── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">سجل الحضور والغياب</h1>
        <p className="text-gray-500 text-sm mt-1">تفاصيل حضورك في جميع المجموعات</p>
      </div>

      {/* ─── Stats ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="حاضر"  value={stats.present} icon="✅" color="bg-emerald-50 text-emerald-600" />
        <StatCard label="غائب"  value={stats.absent}  icon="❌" color="bg-rose-50 text-rose-600"       />
        <StatCard label="متأخر" value={stats.late}    icon="⏰" color="bg-amber-50 text-amber-600"     />
        <StatCard label="معفى"  value={stats.excused} icon="📝" color="bg-sky-50 text-sky-600"         />
      </div>

      {/* ─── نسبة الحضور الإجمالية ─── */}
      {stats.total > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">نسبة الحضور الإجمالية</span>
            <span className={`text-lg font-bold ${
              stats.rate >= 80 ? "text-emerald-600" :
              stats.rate >= 60 ? "text-amber-600"   : "text-rose-600"
            }`}>
              {stats.rate}%
            </span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                stats.rate >= 80 ? "bg-emerald-500" :
                stats.rate >= 60 ? "bg-amber-500"   : "bg-rose-500"
              }`}
              style={{ width: `${stats.rate}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1.5">
            {stats.present} حاضر من أصل {stats.total} حصة
          </p>
        </div>
      )}

      {/* ─── Filters ─── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالتاريخ أو اسم الدرس..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">كل المجموعات</option>
          {groups.map(([id, name]) => (
            <option key={id} value={String(id)}>{name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">كل الحالات</option>
          <option value="present">حاضر</option>
          <option value="absent">غائب</option>
          <option value="late">متأخر</option>
          <option value="excused">معفى</option>
        </select>
      </div>

      {/* ─── Records ─── */}
      {records.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد سجلات حضور بعد
        </div>
      ) : groupIds.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد نتائج مطابقة لبحثك
        </div>
      ) : (
        groupIds.map((gid) => {
          const group = grouped[gid];
          const rate  = groupRate(group.items);
          return (
            <div key={gid} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">

              {/* Group header مع نسبة حضور */}
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-semibold text-gray-800">{group.name}</h2>
                <span className={`text-sm font-bold ${
                  rate >= 80 ? "text-emerald-600" :
                  rate >= 60 ? "text-amber-600"   : "text-rose-600"
                }`}>
                  {rate}%
                </span>
              </div>

              {/* شريط نسبة المجموعة */}
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-4">
                <div
                  className={`h-full rounded-full ${
                    rate >= 80 ? "bg-emerald-500" :
                    rate >= 60 ? "bg-amber-500"   : "bg-rose-500"
                  }`}
                  style={{ width: `${rate}%` }}
                />
              </div>

              <ul className="divide-y divide-gray-50">
                {group.items.map((r) => (
                  <li key={r.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl shrink-0">
                        {STATUS_CONFIG[r.status]?.icon ?? "❓"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-gray-800 font-medium">
                          {formatDate(r.date)}
                        </p>
                        {r.lesson?.name && (
                          <p className="text-xs text-gray-400 mt-0.5 truncate">
                            📖 {r.lesson.name}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge status={r.status} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}
    </div>
  );
}