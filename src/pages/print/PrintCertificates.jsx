import { useState, useEffect, useRef } from "react";
import api from "../../api/axios";
import { useReactToPrint } from "react-to-print";

export default function PrintCertificates() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Customization
  const [title, setTitle] = useState("شهادة تقدير وتفوق");
  const [message, setMessage] = useState("يسر إدارة المنصة أن تتقدم بخالص الشكر والتقدير للطالب/ة المتميز/ة");
  const [teacherName, setTeacherName] = useState("أ. محمد أحمد");
  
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
    documentTitle: "شهادات التقدير",
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">طباعة شهادات التقدير</h1>
          <p className="text-sm text-gray-500 mt-0.5">تصميم وطباعة شهادات تقدير للطلاب المتفوقين</p>
        </div>
        <button
          onClick={handlePrint}
          disabled={students.length === 0}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
        >
          🖨️ طباعة
        </button>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-gray-700">إعدادات الشهادة</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
             <label className="block text-xs font-medium text-gray-600 mb-1">المجموعة</label>
             <select
                value={selectedGroup}
                onChange={(e) => handleGroupChange(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="">— اختر مجموعة —</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
          </div>
          <div>
             <label className="block text-xs font-medium text-gray-600 mb-1">عنوان الشهادة</label>
             <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="col-span-2">
             <label className="block text-xs font-medium text-gray-600 mb-1">نص الشهادة</label>
             <input type="text" value={message} onChange={(e) => setMessage(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div>
             <label className="block text-xs font-medium text-gray-600 mb-1">اسم المعلم (للتوقيع)</label>
             <input type="text" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>
      </div>

      {students.length > 0 && (
        <div className="bg-gray-100 p-8 rounded-xl border border-gray-200 overflow-auto h-[600px]">
          <div ref={printRef} className="print-container space-y-8">
            <style>{`
              @media print {
                @page { size: A4 landscape; margin: 0; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .print-container { padding: 0 !important; background: white !important; }
                .certificate-page { width: 297mm; height: 210mm; page-break-after: always; display: flex; align-items: center; justify-center; padding: 20mm; }
              }
            `}</style>
            
            {students.map((student) => (
              <div key={student.id} className="certificate-page relative bg-white overflow-hidden border-8 border-double border-indigo-800 rounded-sm shadow-sm m-4 flex flex-col items-center justify-center p-12 text-center" style={{ minHeight: '500px' }}>
                
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-100 rounded-br-full opacity-50"></div>
                <div className="absolute bottom-0 right-0 w-32 h-32 bg-emerald-100 rounded-tl-full opacity-50"></div>
                
                <h1 className="text-5xl font-extrabold text-indigo-900 mb-8 font-serif">{title}</h1>
                
                <p className="text-xl text-gray-700 mb-6 leading-relaxed max-w-2xl">{message}</p>
                
                <h2 className="text-4xl font-bold text-emerald-700 mb-8 border-b-2 border-emerald-200 pb-2 inline-block">
                  {student.user?.name}
                </h2>
                
                <p className="text-lg text-gray-600 mb-16">
                  نظير جهده وتميزه في المجموعة، متمنين له دوام التوفيق والنجاح.
                </p>
                
                <div className="w-full flex justify-between px-16 mt-auto">
                  <div className="text-center">
                    <p className="text-sm text-gray-500 mb-2">التاريخ</p>
                    <p className="font-semibold border-t border-gray-300 pt-1 w-32 mx-auto">{new Date().toLocaleDateString('ar-EG')}</p>
                  </div>
                  
                  <div className="text-center">
                    <div className="w-24 h-24 mx-auto mb-2 opacity-80 flex items-center justify-center">
                      <span className="text-5xl">🏅</span>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-sm text-gray-500 mb-2">توقيع المعلم</p>
                    <p className="font-semibold text-xl font-signature border-t border-gray-300 pt-1 w-40 mx-auto text-indigo-900">{teacherName}</p>
                  </div>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}
      
      {!selectedGroup && (
        <div className="flex items-center justify-center h-64 text-gray-400 bg-white rounded-xl border border-gray-100 shadow-sm">
          الرجاء اختيار مجموعة لمعاينة الشهادات
        </div>
      )}
    </div>
  );
}
