import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function SubscriptionSettings() {
  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [plansRes, subRes, studentsRes] = await Promise.all([
        api.get("/subscription-plans"),
        api.get("/teacher/subscription"),
        api.get("/students"),
      ]);
      setPlans(plansRes.data);
      setCurrentSub(subRes.data.subscription);
      const students = studentsRes.data.data ?? studentsRes.data;
      setStudentCount(Array.isArray(students) ? students.length : 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSubscribe = async (planId) => {
    if (!confirm("تأكيد الاشتراك في هذه الباقة؟")) return;
    setSubscribing(true);
    try {
      await api.post("/teacher/subscribe", { plan_id: planId });
      alert("✅ تم الاشتراك بنجاح!");
      fetchAll();
    } catch (err) {
      alert("حدث خطأ أثناء الاشتراك: " + (err.response?.data?.message ?? err.message));
    } finally {
      setSubscribing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const currentPlanId = currentSub?.subscription_plan_id;
  const currentPlan = plans.find(p => p.id === currentPlanId);
  const maxStudents = currentPlan?.max_students ?? 10; // مجانية = 10
  const isAtLimit = maxStudents !== null && studentCount >= maxStudents;
  const usagePercent = maxStudents ? Math.min(100, Math.round((studentCount / maxStudents) * 100)) : 0;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">الباقة والاشتراك</h1>
        <p className="text-sm text-gray-500 mt-1">إدارة باقتك وترقيتها لاستيعاب المزيد من الطلاب</p>
      </div>

      {/* Usage Card */}
      <div className={`p-5 rounded-xl border-2 ${isAtLimit ? 'border-red-400 bg-red-50' : 'border-indigo-200 bg-indigo-50'}`}>
        <div className="flex justify-between items-start mb-3">
          <div>
            <h2 className="font-bold text-gray-800">
              {currentPlan ? currentPlan.name : "الباقة المجانية"}
            </h2>
            <p className="text-sm text-gray-600 mt-0.5">استخدام الطلاب</p>
          </div>
          <span className={`text-2xl font-black ${isAtLimit ? 'text-red-600' : 'text-indigo-700'}`}>
            {studentCount} / {maxStudents ?? "∞"}
          </span>
        </div>

        {maxStudents && (
          <>
            <div className="w-full bg-white rounded-full h-3 mb-2 border border-gray-200">
              <div
                className={`h-3 rounded-full transition-all ${isAtLimit ? 'bg-red-500' : 'bg-indigo-500'}`}
                style={{ width: `${usagePercent}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-500">{usagePercent}% من الطاقة الاستيعابية</p>
          </>
        )}

        {isAtLimit && (
          <div className="mt-3 p-3 bg-red-100 text-red-700 rounded-lg text-sm font-medium">
            ⚠️ وصلت للحد الأقصى! قم بالترقية لإضافة المزيد من الطلاب.
          </div>
        )}
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {plans.map((plan) => {
          const isActive = plan.id === currentPlanId;
          const isFree = parseFloat(plan.price) === 0;

          return (
            <div
              key={plan.id}
              className={`border-2 rounded-2xl p-6 bg-white relative transition-shadow hover:shadow-md ${
                isActive ? 'border-indigo-600 shadow-lg shadow-indigo-100' : 'border-gray-200'
              }`}
            >
              {isActive && (
                <span className="absolute -top-3 right-4 bg-indigo-600 text-white px-3 py-1 text-xs font-bold rounded-full">
                  ✓ باقتك الحالية
                </span>
              )}

              <h2 className="text-xl font-bold text-gray-800">{plan.name}</h2>
              <div className="mt-3 mb-5">
                <span className="text-4xl font-extrabold text-gray-900">
                  {isFree ? 'مجاناً' : `$${plan.price}`}
                </span>
                {!isFree && <span className="text-gray-500 mr-1 text-sm">/ شهرياً</span>}
              </div>

              <div className="mb-2 text-sm font-semibold text-gray-500">
                الحد الأقصى للطلاب:{" "}
                <span className="text-gray-800 font-bold">
                  {plan.max_students ?? "غير محدود ∞"}
                </span>
              </div>

              <ul className="space-y-2 mb-6 mt-4">
                {(plan.features ?? []).map((feature, idx) => (
                  <li key={idx} className="flex items-start text-sm text-gray-600">
                    <span className="text-emerald-500 ml-2 shrink-0">✔</span>
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={isActive || subscribing}
                className={`w-full py-2.5 rounded-xl font-bold transition-colors text-sm ${
                  isActive
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {isActive ? 'أنت مشترك بالفعل' : subscribing ? 'جاري...' : 'اشترك الآن'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Note */}
      <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-sm text-amber-800">
        <strong>ملاحظة:</strong> في الوقت الحالي تتم الترقية يدوياً عبر التواصل مع الأدمن. سيتم إضافة بوابة دفع قريباً.
      </div>

      <div className="text-center">
        <Link to="/dashboard" className="text-sm text-indigo-600 hover:underline">
          ← العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
