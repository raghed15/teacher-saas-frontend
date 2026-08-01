import { useEffect, useState } from "react";
import api from "../api/axios";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", {
    year: "numeric", month: "long", day: "numeric",
  });
}

function CertificateCard({ cert }) {
  const handleVerify = () => {
    window.open(
      `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/api/certificates/verify/${cert.code}`,
      "_blank"
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4">
      {/* أيقونة وعنوان */}
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-xl bg-amber-50 flex items-center justify-center text-3xl shrink-0">
          🏅
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-gray-800 text-base leading-snug">{cert.title}</h3>
          {cert.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{cert.description}</p>
          )}
        </div>
      </div>

      {/* تفاصيل */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="bg-gray-50 rounded-lg px-3 py-2">
          <p className="text-xs text-gray-400 mb-0.5">المجموعة</p>
          <p className="font-medium text-gray-700 truncate">{cert.group?.name || "—"}</p>
        </div>
        <div className="bg-gray-50 rounded-lg px-3 py-2">
          <p className="text-xs text-gray-400 mb-0.5">تاريخ الإصدار</p>
          <p className="font-medium text-gray-700">{formatDate(cert.issued_at || cert.created_at)}</p>
        </div>
        {cert.grade && (
          <div className="bg-indigo-50 rounded-lg px-3 py-2 col-span-2">
            <p className="text-xs text-indigo-400 mb-0.5">التقدير</p>
            <p className="font-bold text-indigo-700">{cert.grade}</p>
          </div>
        )}
      </div>

      {/* كود التحقق وزر */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-gray-50">
        <div>
          <p className="text-xs text-gray-400">كود التحقق</p>
          <p className="text-xs font-mono text-gray-600 mt-0.5 tracking-wide">{cert.code}</p>
        </div>
        <button
          onClick={handleVerify}
          className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors shrink-0"
        >
          🔍 تحقق
        </button>
      </div>
    </div>
  );
}

export default function StudentCertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/certificates")
      .then((res) => setCertificates(res.data.data ?? res.data))
      .catch(() => setError("حدث خطأ أثناء تحميل الشهادات"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">شهاداتي</h1>
        <p className="text-gray-500 text-sm mt-1">
          {loading ? "جاري التحميل..." : `${certificates.length} شهادة`}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
              <div className="flex gap-4 mb-4">
                <div className="w-14 h-14 bg-gray-100 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-1/2" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-12 bg-gray-100 rounded-lg" />
                <div className="h-12 bg-gray-100 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center">
          <div className="text-5xl mb-4">🏅</div>
          <h3 className="text-lg font-semibold text-gray-700 mb-1">لا توجد شهادات بعد</h3>
          <p className="text-sm text-gray-400">ستظهر شهاداتك هنا بعد إصدارها من المعلم</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {certificates.map((cert) => (
            <CertificateCard key={cert.id} cert={cert} />
          ))}
        </div>
      )}
    </div>
  );
}