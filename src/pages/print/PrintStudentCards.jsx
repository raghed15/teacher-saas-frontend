import { useState, useEffect, useRef } from "react";
import api from "../../api/axios";
import QRCode from "react-qr-code";
import { useReactToPrint } from "react-to-print";

export default function PrintStudentCards() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    api.get("/groups").then((res) => {
      setGroups(res.data.data ?? res.data);
    }).catch(() => {});
  }, []);

  const handleGroupChange = async (groupId) => {
    setSelectedGroup(groupId);
    if (!groupId) {
      setStudents([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/groups/${groupId}`);
      setStudents(data.students ?? []);
    } catch {
      alert("فشل جلب الطلاب");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "كروت الطلاب",
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">طباعة بطاقات الطلاب (ID Cards)</h1>
          <p className="text-sm text-gray-500 mt-0.5">اختر مجموعة لطباعة بطاقات الباركود لطلابها</p>
        </div>
        <button
          onClick={handlePrint}
          disabled={students.length === 0}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
        >
          🖨️ طباعة
        </button>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3 items-center">
        <select
          value={selectedGroup}
          onChange={(e) => handleGroupChange(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 min-w-64"
        >
          <option value="">— اختر مجموعة —</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        {loading && <span className="text-sm text-gray-400">جاري التحميل...</span>}
      </div>

      {students.length > 0 && (
        <div className="bg-gray-100 p-8 rounded-xl border border-gray-200 overflow-auto h-[600px]">
          <div ref={printRef} className="print-container">
            {/* 
              CSS for print to make sure it looks like real cards. 
              We use a grid that breaks nicely on A4 paper.
            */}
            <style>{`
              @media print {
                @page { size: A4; margin: 10mm; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .print-container { padding: 0 !important; background: white !important; }
              }
            `}</style>
            
            <div className="grid grid-cols-2 gap-6 p-4">
              {students.map((student) => (
                <div key={student.id} className="border-2 border-indigo-600 rounded-2xl flex flex-row overflow-hidden h-48 bg-white shadow-sm" style={{ pageBreakInside: 'avoid' }}>
                  {/* Left Side (QR Code) */}
                  <div className="bg-indigo-50 w-1/3 flex flex-col items-center justify-center p-4 border-l border-indigo-100">
                    <QRCode value={student.barcode || student.id.toString()} size={100} />
                    <p className="text-[10px] text-gray-500 mt-2 font-mono tracking-wider">{student.barcode}</p>
                  </div>
                  {/* Right Side (Info) */}
                  <div className="w-2/3 p-4 flex flex-col justify-center text-right rtl">
                    <h2 className="text-lg font-bold text-indigo-900 mb-1">{student.user?.name}</h2>
                    <p className="text-sm text-gray-600 font-medium mb-3">بطاقة دخول المنصة</p>
                    
                    <div className="space-y-1 mt-auto">
                      <p className="text-xs text-gray-500"><span className="font-semibold text-gray-700">هاتف الطالب:</span> {student.user?.phone || "—"}</p>
                      <p className="text-xs text-gray-500"><span className="font-semibold text-gray-700">هاتف ولي الأمر:</span> {student.parent_phone || "—"}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {!selectedGroup && (
        <div className="flex items-center justify-center h-64 text-gray-400 bg-white rounded-xl border border-gray-100 shadow-sm">
          الرجاء اختيار مجموعة لمعاينة البطاقات
        </div>
      )}
    </div>
  );
}
