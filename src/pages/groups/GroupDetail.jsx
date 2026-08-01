import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../../api/axios";
import GroupForm from "./GroupForm";

function formatCurrency(v) {
  return Number(v || 0).toLocaleString("ar-EG", { maximumFractionDigits: 2 }) + " د.أ";
}
function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
}

function Badge({ children, color = "gray" }) {
  const colors = {
    gray: "bg-gray-100 text-gray-600",
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
    green: "bg-green-100 text-green-700",
    sky: "bg-sky-100 text-sky-700",
  };
  return <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${colors[color]}`}>{children}</span>;
}

function StatMini({ label, value, color = "indigo" }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
  };
  return (
    <div className={`rounded-xl p-4 text-center ${colors[color]}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-1 opacity-75">{label}</p>
    </div>
  );
}

const DAYS_AR = { sun: "أحد", mon: "إثنين", tue: "ثلاثاء", wed: "أربعاء", thu: "خميس", fri: "جمعة", sat: "سبت" };

export default function GroupDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [activeTab, setActiveTab] = useState("students");

  // Enroll student
  const [allStudents, setAllStudents] = useState([]);
  const [enrollStudentId, setEnrollStudentId] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState("");

  const fetchGroup = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/groups/${id}`);
      setGroup(data);
    } catch {
      navigate("/groups");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllStudents = async () => {
    try {
      const { data } = await api.get("/students");
      setAllStudents(data.data ?? data);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchGroup();
    fetchAllStudents();
  }, [id]);

  const handleDelete = async () => {
    if (!confirm(`تأكيد حذف المجموعة "${group?.name}"؟`)) return;
    try {
      await api.delete(`/groups/${id}`);
      navigate("/groups");
    } catch { alert("فشل حذف المجموعة"); }
  };

  const handleEnroll = async () => {
    if (!enrollStudentId) return;
    setEnrolling(true);
    setEnrollError("");
    try {
      await api.post(`/groups/${id}/enroll`, { student_id: Number(enrollStudentId) });
      setEnrollStudentId("");
      await fetchGroup();
    } catch (err) {
      setEnrollError(err.response?.data?.message ?? "فشل تسجيل الطالب");
    } finally {
      setEnrolling(false);
    }
  };

  const handleRemove = async (studentId, studentName) => {
    if (!confirm(`إزالة "${studentName}" من المجموعة؟`)) return;
    try {
      await api.post(`/groups/${id}/remove`, { student_id: studentId });
      await fetchGroup();
    } catch { alert("فشل إزالة الطالب"); }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  if (!group) return null;

  const students = group.students ?? [];
  const schedule = group.schedule ?? [];

  // Students not yet enrolled
  const enrolledIds = new Set(students.map((s) => s.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id));

  const tabs = [
    { key: "students", label: `الطلاب (${students.length})` },
    { key: "info", label: "معلومات المجموعة" },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link to="/groups" className="hover:text-indigo-600 transition-colors">المجموعات</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium">{group.name}</span>
      </div>

      {/* Hero */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-2xl shrink-0">👥</div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-800">{group.name}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            {group.center && <Badge color="emerald">{group.center.name}</Badge>}
            {group.educationStage && <Badge color="indigo">{group.educationStage.name}</Badge>}
            {schedule.map((s, i) => (
              <Badge key={i} color="sky">{DAYS_AR[s.day] ?? s.day} {s.time ?? ""}</Badge>
            ))}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setShowEdit(true)} className="px-4 py-2 text-sm font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors">✏️ تعديل</button>
          <button onClick={handleDelete} className="px-4 py-2 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 text-red-600 transition-colors">🗑️ حذف</button>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatMini label="عدد الطلاب" value={students.length} color="indigo" />
        <StatMini label="السعر الشهري" value={formatCurrency(group.monthly_price)} color="emerald" />
        <StatMini label="الإيراد المتوقع" value={formatCurrency(Number(group.monthly_price) * students.length)} color="amber" />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-100">
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeTab === t.key ? "border-indigo-600 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Students tab */}
      {activeTab === "students" && (
        <div className="space-y-4">
          {/* Enroll student */}
          <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">تسجيل طالب جديد</h3>
            <div className="flex gap-3">
              <select
                value={enrollStudentId}
                onChange={(e) => { setEnrollStudentId(e.target.value); setEnrollError(""); }}
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white"
              >
                <option value="">— اختر طالباً —</option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>{s.user?.name}</option>
                ))}
              </select>
              <button
                onClick={handleEnroll}
                disabled={!enrollStudentId || enrolling}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                {enrolling ? "..." : "تسجيل"}
              </button>
            </div>
            {enrollError && <p className="text-red-500 text-xs mt-2">{enrollError}</p>}
          </div>

          {/* Students table */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            {students.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-4xl mb-3">🎓</div>
                <p className="text-gray-500 font-medium">لا يوجد طلاب في هذه المجموعة</p>
                <p className="text-sm text-gray-400 mt-1">سجّل أول طالب من القائمة أعلاه</p>
              </div>
            ) : (
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-3 font-medium text-gray-500">#</th>
                    <th className="px-4 py-3 font-medium text-gray-500">الطالب</th>
                    <th className="px-4 py-3 font-medium text-gray-500">الهاتف</th>
                    <th className="px-4 py-3 font-medium text-gray-500">هاتف ولي الأمر</th>
                    <th className="px-4 py-3 font-medium text-gray-500">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, idx) => (
                    <tr key={s.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400 text-xs">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <Link to={`/students/${s.id}`} className="font-medium text-gray-800 hover:text-indigo-600 transition-colors">
                          {s.user?.name ?? "—"}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{s.user?.phone ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-600">{s.parent_phone ?? "—"}</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleRemove(s.id, s.user?.name)}
                          className="text-xs text-gray-400 hover:text-red-600 font-medium transition-colors"
                        >
                          إزالة
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Info tab */}
      {activeTab === "info" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">بيانات المجموعة</h3>
            {[
              { label: "اسم المجموعة", value: group.name },
              { label: "المركز", value: group.center?.name },
              { label: "المرحلة التعليمية", value: group.educationStage?.name },
              { label: "السعر الشهري", value: formatCurrency(group.monthly_price) },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between items-start py-2 border-b border-gray-50 last:border-0">
                <span className="text-sm text-gray-500">{label}</span>
                <span className="text-sm text-gray-800 font-medium">{value || "—"}</span>
              </div>
            ))}
          </div>
          <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">الجدول الأسبوعي</h3>
            {schedule.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">لم يُحدَّد جدول بعد</p>
            ) : (
              <div className="space-y-2">
                {schedule.map((s, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <span className="text-sm text-gray-700 font-medium">{DAYS_AR[s.day] ?? s.day}</span>
                    <Badge color="sky">{s.time ?? "—"}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showEdit && (
        <GroupForm
          group={group}
          onClose={() => setShowEdit(false)}
          onSaved={() => { setShowEdit(false); fetchGroup(); }}
        />
      )}
    </div>
  );
}