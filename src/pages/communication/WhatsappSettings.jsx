import { useState, useEffect } from "react";
import api from "../../api/axios";

export default function WhatsappSettings() {
  const [form, setForm] = useState({
    whatsapp_phone: "",
    whatsapp_api_token: "",
    whatsapp_provider: "ultramsg"
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await api.get("/teacher/profile");
        const teacher = data.teacher || {};
        setForm({
          whatsapp_phone: teacher.whatsapp_phone || "",
          whatsapp_api_token: teacher.whatsapp_api_token || "",
          whatsapp_provider: teacher.whatsapp_provider || "ultramsg"
        });
      } catch (err) {
        console.error("فشل جلب إعدادات الواتساب");
      } finally {
        setFetching(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg("");
    try {
      await api.put("/teacher/whatsapp-settings", form);
      setSuccessMsg("تم حفظ إعدادات الواتساب بنجاح!");
    } catch (err) {
      alert("فشل حفظ الإعدادات");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="p-8 text-center text-gray-500">جاري التحميل...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-2xl">
            💬
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">إعدادات ربط الواتساب (UltraMsg)</h1>
            <p className="text-sm text-gray-500 mt-1">اربط حسابك لإرسال الرسائل للطلاب تلقائياً</p>
          </div>
        </div>

        {successMsg && (
          <div className="bg-emerald-50 text-emerald-700 p-4 rounded-lg mb-6 border border-emerald-100 flex items-center gap-2">
            <span>✅</span> {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">مزود الخدمة</label>
            <select
              value={form.whatsapp_provider}
              onChange={(e) => setForm({ ...form, whatsapp_provider: e.target.value })}
              className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-gray-50"
            >
              <option value="ultramsg">UltraMsg (موصى به)</option>
              <option value="custom">Custom Provider</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              رقم الـ Instance (مثال: instance12345)
            </label>
            <input
              type="text"
              value={form.whatsapp_phone}
              onChange={(e) => setForm({ ...form, whatsapp_phone: e.target.value })}
              placeholder="instance..."
              className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              required
            />
            <p className="text-xs text-gray-400 mt-1">يستخدم هذا الحقل لتخزين الـ Instance ID الخاص بـ UltraMsg</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              الرمز المميز (API Token)
            </label>
            <input
              type="text"
              value={form.whatsapp_api_token}
              onChange={(e) => setForm({ ...form, whatsapp_api_token: e.target.value })}
              placeholder="توكن الـ API الخاص بك"
              className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="pt-4 border-t border-gray-100">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              {loading ? "جاري الحفظ..." : "حفظ الإعدادات"}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
        <h3 className="font-bold text-blue-900 mb-2">كيف أحصل على بيانات UltraMsg؟</h3>
        <ol className="list-decimal list-inside text-sm text-blue-800 space-y-2">
          <li>قم بالتسجيل في موقع <a href="https://ultramsg.com" target="_blank" rel="noreferrer" className="underline font-bold">UltraMsg.com</a></li>
          <li>قم بإنشاء Instance جديد وامسح كود الـ QR من واتساب الخاص بك (الأجهزة المرتبطة).</li>
          <li>انسخ الـ <strong>Instance ID</strong> وضعه في الحقل الأول هنا.</li>
          <li>انسخ الـ <strong>Token</strong> وضعه في الحقل الثاني هنا.</li>
        </ol>
      </div>
    </div>
  );
}
