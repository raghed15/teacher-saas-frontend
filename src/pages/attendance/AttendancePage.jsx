import { useEffect, useState, useCallback, useRef } from "react";
import api from "../../api/axios";
import QRScanner from "./QRScanner";

const STATUS_OPTIONS = [
  { value: "present", label: "حاضر", color: "bg-emerald-100 text-emerald-700" },
  { value: "absent",  label: "غائب",  color: "bg-red-100 text-red-700" },
  { value: "late",    label: "متأخر", color: "bg-amber-100 text-amber-700" },
  { value: "excused", label: "معذور", color: "bg-sky-100 text-sky-700" },
];

function StatusBadge({ status }) {
  const opt = STATUS_OPTIONS.find((s) => s.value === status);
  if (!opt) return <span className="text-gray-300 text-xs">—</span>;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${opt.color}`}>
      {opt.label}
    </span>
  );
}

function StatusSelect({ value, onChange }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border border-gray-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white"
    >
      {STATUS_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-t border-gray-100 animate-pulse">
      {[...Array(4)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

export default function AttendancePage() {
  const [groups, setGroups]         = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [date, setDate]             = useState(() => new Date().toISOString().slice(0, 10));
  const [groupStudents, setGroupStudents] = useState([]);
  const [attendance, setAttendance] = useState({}); // { student_id: status }
  const [loadingGroup, setLoadingGroup]   = useState(false);
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [saving, setSaving]         = useState(false);
  const [sendWhatsapp, setSendWhatsapp] = useState(false);
  const [saved, setSaved]           = useState(false);
  const [error, setError]           = useState("");

  // Barcode scan
  const [barcode, setBarcode]       = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning]     = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const barcodeRef = useRef(null);

  // Load groups once
  useEffect(() => {
    api.get("/groups").then((res) => {
      setGroups(res.data.data ?? res.data);
    }).catch(() => {});
  }, []);

  // Load group students + existing attendance whenever group or date changes
  const loadGroupData = useCallback(async () => {
    if (!selectedGroup) { setGroupStudents([]); setAttendance({}); return; }
    setLoadingGroup(true);
    setError("");
    try {
      const [groupRes, attRes] = await Promise.all([
        api.get(`/groups/${selectedGroup}`),
        api.get("/attendances", { params: { group_id: selectedGroup, date } }),
      ]);
      const students = groupRes.data.students ?? [];
      setGroupStudents(students);

      // Build attendance map from existing records
      const existing = attRes.data ?? [];
      const map = {};
      // Default all students to "present"
      students.forEach((s) => { map[s.id] = "present"; });
      // Override with saved records
      existing.forEach((a) => { map[a.student_id] = a.status; });
      setAttendance(map);
    } catch {
      setError("فشل تحميل بيانات المجموعة");
    } finally {
      setLoadingGroup(false);
    }
  }, [selectedGroup, date]);

  useEffect(() => { loadGroupData(); }, [loadGroupData]);

  const setStudentStatus = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status) => {
    const map = {};
    groupStudents.forEach((s) => { map[s.id] = status; });
    setAttendance(map);
  };

  const handleSave = async () => {
    if (!selectedGroup) return;
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const students = groupStudents.map((s) => ({
        student_id: s.id,
        status: attendance[s.id] ?? "present",
      }));
      await api.post("/attendances", {
        group_id: Number(selectedGroup),
        date,
        students,
        send_whatsapp: sendWhatsapp,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل حفظ الحضور");
    } finally {
      setSaving(false);
    }
  };

  const handleScan = async (scannedCode = null) => {
    const code = typeof scannedCode === 'string' ? scannedCode : barcode;
    if (!code || !selectedGroup) return;
    
    setScanning(true);
    setScanResult(null);
    try {
      const { data } = await api.post("/attendances/scan", {
        barcode: code,
        group_id: Number(selectedGroup),
        send_whatsapp: sendWhatsapp,
      });
      setScanResult({ success: true, message: data.message, student: data.student });
      setBarcode("");
      // Reload attendance
      await loadGroupData();
    } catch (err) {
      setScanResult({ success: false, message: err.response?.data?.message ?? "فشل مسح الباركود" });
    } finally {
      setScanning(false);
      barcodeRef.current?.focus();
    }
  };

  const stats = {
    present: Object.values(attendance).filter((v) => v === "present").length,
    absent:  Object.values(attendance).filter((v) => v === "absent").length,
    late:    Object.values(attendance).filter((v) => v === "late").length,
    excused: Object.values(attendance).filter((v) => v === "excused").length,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">الحضور</h1>
          <p className="text-sm text-gray-500 mt-0.5">تسجيل حضور الطلاب يومياً</p>
        </div>
      </div>

      {/* Filters row */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap gap-3 items-center">
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white min-w-48"
        >
          <option value="">— اختر مجموعة —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />

        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none mr-auto">
          <input
            type="checkbox"
            checked={sendWhatsapp}
            onChange={(e) => setSendWhatsapp(e.target.checked)}
            className="w-4 h-4 accent-indigo-600"
          />
          إرسال إشعار واتساب للغياب
        </label>
      </div>

      {/* Barcode scanner */}
      {selectedGroup && (
        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">مسح الباركود / QR</h3>
          <div className="flex gap-3">
            <input
              ref={barcodeRef}
              type="text"
              placeholder="امسح أو أدخل الباركود..."
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleScan()}
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              onClick={handleScan}
              disabled={!barcode || scanning}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {scanning ? "..." : "مسح"}
            </button>
            <button
              onClick={() => setShowScanner(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              📷 كاميرا
            </button>
          </div>
          {scanResult && (
            <p className={`text-xs mt-2 font-medium ${scanResult.success ? "text-emerald-600" : "text-red-500"}`}>
              {scanResult.success ? `✓ ${scanResult.student?.user?.name ?? ""} — ${scanResult.message}` : `✕ ${scanResult.message}`}
            </p>
          )}
          {showScanner && (
            <QRScanner
              onScan={(text) => {
                setShowScanner(false);
                setBarcode(text);
                handleScan(text);
              }}
              onClose={() => setShowScanner(false)}
            />
          )}
        </div>
      )}

      {/* Stats bar */}
      {selectedGroup && groupStudents.length > 0 && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "حاضر",  value: stats.present, color: "bg-emerald-50 text-emerald-700" },
            { label: "غائب",  value: stats.absent,  color: "bg-red-50 text-red-700" },
            { label: "متأخر", value: stats.late,    color: "bg-amber-50 text-amber-700" },
            { label: "معذور", value: stats.excused, color: "bg-sky-50 text-sky-700" },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl p-4 text-center ${s.color}`}>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs mt-1 opacity-75">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Attendance table */}
      {!selectedGroup ? (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm flex flex-col items-center justify-center py-20 text-center">
          <div className="text-5xl mb-4">✅</div>
          <h3 className="text-lg font-semibold text-gray-700 mb-1">اختر مجموعة</h3>
          <p className="text-sm text-gray-400">اختر مجموعة وتاريخاً لتسجيل الحضور</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          {/* Table toolbar */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div className="flex gap-2">
              {STATUS_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => markAll(o.value)}
                  className={`text-xs font-medium px-2.5 py-1 rounded-lg ${o.color} hover:opacity-80 transition-opacity`}
                >
                  الكل {o.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              {error && <p className="text-red-500 text-xs">{error}</p>}
              {saved && <p className="text-emerald-600 text-xs font-medium">✓ تم الحفظ</p>}
              <button
                onClick={handleSave}
                disabled={saving || groupStudents.length === 0}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? "جاري الحفظ..." : "حفظ الحضور"}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الطالب</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الهاتف</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {loadingGroup
                  ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                  : groupStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-12 text-center text-gray-400 text-sm">
                        لا يوجد طلاب في هذه المجموعة
                      </td>
                    </tr>
                  ) : groupStudents.map((s, idx) => (
                    <tr key={s.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400 text-xs">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{s.user?.name ?? "—"}</p>
                        {s.barcode && <p className="text-xs text-gray-400 mt-0.5">{s.barcode}</p>}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{s.user?.phone ?? "—"}</td>
                      <td className="px-4 py-3">
                        <StatusSelect
                          value={attendance[s.id] ?? "present"}
                          onChange={(val) => setStudentStatus(s.id, val)}
                        />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}