import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../../api/axios";
import StudentForm from "./StudentForm";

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
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${colors[color]}`}>
      {children}
    </span>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between items-start py-2 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500 shrink-0 ml-4">{label}</span>
      <span className="text-sm text-gray-800 font-medium text-left">{value || "—"}</span>
    </div>
  );
}

function StatMini({ label, value, color = "indigo" }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    sky: "bg-sky-50 text-sky-700",
  };
  return (
    <div className={`rounded-xl p-4 text-center ${colors[color]}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-1 opacity-75">{label}</p>
    </div>
  );
}

const INVOICE_STATUS = {
  paid: { label: "مدفوعة", color: "green" },
  unpaid: { label: "غير مدفوعة", color: "red" },
  partially_paid: { label: "مدفوعة جزئياً", color: "amber" },
  cancelled: { label: "ملغاة", color: "gray" },
};

const ATTENDANCE_STATUS = {
  present: { label: "حاضر", color: "green" },
  absent: { label: "غائب", color: "red" },
  late: { label: "متأخر", color: "amber" },
  excused: { label: "بعذر", color: "sky" },
};

// ── Enroll in group widget ──────────────────────────────────────────────────
function EnrollGroupWidget({ studentId, enrolledGroups, onEnrolled }) {
  const [allGroups, setAllGroups]       = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [enrolling, setEnrolling]       = useState(false);
  const [removing, setRemoving]         = useState(null);
  const [error, setError]               = useState("");

  useEffect(() => {
    api.get("/groups").then((r) => setAllGroups(r.data.data ?? r.data)).catch(() => {});
  }, []);

  const enrolledIds = new Set(enrolledGroups.map((g) => g.id));
  const available   = allGroups.filter((g) => !enrolledIds.has(g.id));

  const handleEnroll = async () => {
    if (!selectedGroup) return;
    setEnrolling(true);
    setError("");
    try {
      await api.post(`/groups/${selectedGroup}/enroll`, { student_id: Number(studentId) });
      setSelectedGroup("");
      onEnrolled();
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل تسجيل الطالب في المجموعة");
    } finally {
      setEnrolling(false);
    }
  };

  const handleRemove = async (groupId, groupName) => {
    if (!confirm(`إزالة الطالب من مجموعة "${groupName}"؟`)) return;
    setRemoving(groupId);
    try {
      await api.post(`/groups/${groupId}/remove`, { student_id: Number(studentId) });
      onEnrolled();
    } catch {
      alert("فشل إزالة الطالب من المجموعة");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Enroll form */}
      <div className="flex gap-2">
        <select
          value={selectedGroup}
          onChange={(e) => { setSelectedGroup(e.target.value); setError(""); }}
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white"
        >
          <option value="">— اختر مجموعة —</option>
          {available.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <button
          onClick={handleEnroll}
          disabled={!selectedGroup || enrolling}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {enrolling ? "..." : "تسجيل"}
        </button>
      </div>
      {error && <p className="text-red-500 text-xs">{error}</p>}

      {/* Current groups */}
      {enrolledGroups.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-3">لم يُسجَّل في أي مجموعة</p>
      ) : (
        <div className="space-y-1">
          {enrolledGroups.map((g) => (
            <div key={g.id} className="flex items-center justify-between py-2 px-1 border-b border-gray-50 last:border-0">
              <Link
                to={`/groups/${g.id}`}
                className="text-sm font-medium text-gray-800 hover:text-indigo-600 transition-colors"
              >
                {g.name}
              </Link>
              <div className="flex items-center gap-2">
                {g.educationStage && <Badge color="indigo">{g.educationStage.name}</Badge>}
                <button
                  onClick={() => handleRemove(g.id, g.name)}
                  disabled={removing === g.id}
                  className="text-xs text-gray-400 hover:text-red-600 font-medium transition-colors disabled:opacity-40"
                >
                  {removing === g.id ? "..." : "إزالة"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
// ───────────────────────────────────────────────────────────────────────────

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const fetchStudent = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/students/${id}`);
      setStudent(data);
    } catch {
      navigate("/students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudent(); }, [id]);

  const handleDelete = async () => {
    if (!confirm(`تأكيد حذف الطالب "${student?.user?.name}"؟`)) return;
    try {
      await api.delete(`/students/${id}`);
      navigate("/students");
    } catch {
      alert("فشل حذف الطالب");
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  }
  if (!student) return null;

  const u            = student.user ?? {};
  const attendances  = student.attendances ?? [];
  const examResults  = student.examResults ?? [];
  const invoices     = student.invoices ?? [];
  const groups       = student.groups ?? [];
  const centers      = student.centers ?? [];

  const presentCount   = attendances.filter((a) => a.status === "present").length;
  const absentCount    = attendances.filter((a) => a.status === "absent").length;
  const attendancePct  = attendances.length
    ? Math.round((presentCount / attendances.length) * 100)
    : 0;

  const avgScore = examResults.length
    ? Math.round(examResults.reduce((s, r) => s + Number(r.score ?? 0), 0) / examResults.length)
    : null;

  const totalPaid = invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + Number(i.amount ?? 0), 0);

  const tabs = [
    { key: "overview",    label: "نظرة عامة" },
    { key: "attendance",  label: `الحضور (${attendances.length})` },
    { key: "exams",       label: `الامتحانات (${examResults.length})` },
    { key: "invoices",    label: `الفواتير (${invoices.length})` },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link to="/students" className="hover:text-indigo-600 transition-colors">الطلاب</Link>
        <span>/</span>
        <span className="text-gray-700 font-medium">{u.name}</span>
      </div>

      {/* Hero */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-2xl font-bold shrink-0">
          {u.name?.charAt(0) ?? "؟"}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-800">{u.name}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            {student.educationStage && <Badge color="indigo">{student.educationStage.name}</Badge>}
            {centers.map((c) => <Badge key={c.id} color="emerald">{c.name}</Badge>)}
            {student.barcode && <Badge color="gray">🔖 {student.barcode}</Badge>}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => setShowEdit(true)}
            className="px-4 py-2 text-sm font-medium border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors"
          >
            ✏️ تعديل
          </button>
          <button
            onClick={handleDelete}
            className="px-4 py-2 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
          >
            🗑️ حذف
          </button>
        </div>
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatMini label="نسبة الحضور"   value={`${attendancePct}%`}       color={attendancePct >= 80 ? "emerald" : attendancePct >= 50 ? "amber" : "red"} />
        <StatMini label="المجموعات"      value={groups.length}             color="indigo" />
        <StatMini label="متوسط الدرجات" value={avgScore !== null ? avgScore : "—"} color="sky" />
        <StatMini label="إجمالي المدفوع" value={formatCurrency(totalPaid)} color="emerald" />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-100">
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === t.key
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Overview ── */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <InfoCard title="بيانات الحساب">
            <InfoRow label="الاسم"             value={u.name} />
            <InfoRow label="البريد الإلكتروني" value={u.email} />
            <InfoRow label="الهاتف"            value={u.phone} />
          </InfoCard>

          <InfoCard title="بيانات ولي الأمر">
            <InfoRow label="الاسم"  value={student.parent_name} />
            <InfoRow label="الهاتف" value={student.parent_phone} />
          </InfoCard>

          {/* ── Groups with enroll/remove ── */}
          <InfoCard title="المجموعات">
            <EnrollGroupWidget
              studentId={id}
              enrolledGroups={groups}
              onEnrolled={fetchStudent}
            />
          </InfoCard>

          {student.notes && (
            <InfoCard title="ملاحظات">
              <p className="text-sm text-gray-700 leading-relaxed">{student.notes}</p>
            </InfoCard>
          )}
        </div>
      )}

      {/* ── Attendance ── */}
      {activeTab === "attendance" && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-4 p-4 border-b border-gray-100">
            <Badge color="green">حاضر: {presentCount}</Badge>
            <Badge color="red">غائب: {absentCount}</Badge>
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${attendancePct}%` }} />
            </div>
            <span className="text-sm font-medium text-gray-600">{attendancePct}%</span>
          </div>
          {attendances.length === 0 ? (
            <p className="text-center text-gray-400 py-10">لا توجد سجلات حضور</p>
          ) : (
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">التاريخ</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المجموعة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {attendances.slice().reverse().map((a) => {
                  const st = ATTENDANCE_STATUS[a.status] ?? { label: a.status, color: "gray" };
                  return (
                    <tr key={a.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-700">{formatDate(a.date)}</td>
                      <td className="px-4 py-3 text-gray-600">{a.group?.name ?? "—"}</td>
                      <td className="px-4 py-3"><Badge color={st.color}>{st.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Exams ── */}
      {activeTab === "exams" && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          {examResults.length === 0 ? (
            <p className="text-center text-gray-400 py-10">لا توجد نتائج امتحانات</p>
          ) : (
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">الامتحان</th>
                  <th className="px-4 py-3 font-medium text-gray-500">التاريخ</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الدرجة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">من</th>
                  <th className="px-4 py-3 font-medium text-gray-500">التقدير</th>
                </tr>
              </thead>
              <tbody>
                {examResults.map((r) => {
                  const pct = r.exam?.max_score
                    ? Math.round((r.score / r.exam.max_score) * 100)
                    : null;
                  return (
                    <tr key={r.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-800">{r.exam?.title ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(r.exam?.date)}</td>
                      <td className="px-4 py-3 font-bold text-gray-800">{r.score ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500">{r.exam?.max_score ?? "—"}</td>
                      <td className="px-4 py-3">
                        {pct !== null && (
                          <Badge color={pct >= 80 ? "green" : pct >= 60 ? "amber" : "red"}>{pct}%</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Invoices ── */}
      {activeTab === "invoices" && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          {invoices.length === 0 ? (
            <p className="text-center text-gray-400 py-10">لا توجد فواتير</p>
          ) : (
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الشهر</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المبلغ</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المتبقي</th>
                  <th className="px-4 py-3 font-medium text-gray-500">تاريخ الاستحقاق</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const st = INVOICE_STATUS[inv.status] ?? { label: inv.status, color: "gray" };
                  return (
                    <tr key={inv.id} className="border-t border-gray-50 hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-400">#{inv.id}</td>
                      <td className="px-4 py-3 text-gray-700">{inv.billing_month ?? "—"}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{formatCurrency(inv.amount)}</td>
                      <td className="px-4 py-3 text-gray-600">{formatCurrency(inv.remaining_amount)}</td>
                      <td className="px-4 py-3 text-gray-500">{formatDate(inv.due_date)}</td>
                      <td className="px-4 py-3"><Badge color={st.color}>{st.label}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {showEdit && (
        <StudentForm
          student={student}
          onClose={() => setShowEdit(false)}
          onSaved={() => { setShowEdit(false); fetchStudent(); }}
        />
      )}
    </div>
  );
}