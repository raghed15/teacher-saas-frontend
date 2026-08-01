import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-800">
      {/* Navbar */}
      <header className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-3xl">🎓</span>
            <span className="text-2xl font-black text-indigo-700 tracking-tight">TeacherSaaS</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link to="/login" className="text-gray-600 font-medium hover:text-indigo-600 transition-colors">تسجيل الدخول</Link>
            <Link to="/register" className="bg-indigo-600 text-white px-5 py-2 rounded-lg font-bold hover:bg-indigo-700 shadow-md transition-transform hover:-translate-y-0.5">ابدأ مجاناً</Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50 to-white pt-20 pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 mb-6 leading-tight">
            إدارة دروسك وطلابك <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-emerald-500">
              أصبحت أسهل من أي وقت مضى
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            منصة متكاملة للمدرسين لإدارة الحضور، الامتحانات، المصروفات، وإرسال إشعارات واتساب للطلاب وأولياء الأمور بكل سهولة واحترافية.
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/register" className="bg-indigo-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-lg hover:shadow-indigo-200 transition-all">
              ابدأ تجربتك المجانية
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">كل ما يحتاجه المعلم في مكان واحد</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {[
              { icon: '📱', title: 'إشعارات واتساب', desc: 'تواصل مع الطلاب وأولياء الأمور آلياً لإرسال النتائج والغيابات.' },
              { icon: '📊', title: 'تقارير مالية', desc: 'تتبع إيراداتك ومصروفاتك وصافي ربحك الشهري بدقة.' },
              { icon: '🪪', title: 'حضور بالباركود', desc: 'نظام حضور وانصراف سريع باستخدام الكاميرا والباركود.' },
            ].map((f, i) => (
              <div key={i} className="p-8 bg-slate-50 rounded-2xl border border-slate-100 hover:shadow-lg transition-shadow">
                <div className="text-5xl mb-4">{f.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 bg-slate-50 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">باقات وأسعار تناسب الجميع</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white p-10 rounded-3xl border border-gray-200 shadow-sm">
              <h3 className="text-2xl font-bold text-gray-900">الباقة المجانية</h3>
              <p className="text-gray-500 mt-2 mb-6">للمدرسين المبتدئين</p>
              <div className="text-5xl font-extrabold text-gray-900 mb-8">مجاناً</div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center text-gray-600"><span className="text-emerald-500 ml-2">✔️</span> بحد أقصى 10 طلاب</li>
                <li className="flex items-center text-gray-600"><span className="text-emerald-500 ml-2">✔️</span> إدارة الحضور والغياب</li>
              </ul>
              <Link to="/register" className="block text-center w-full bg-indigo-50 text-indigo-700 font-bold py-3 rounded-xl hover:bg-indigo-100 transition-colors">ابدأ الآن</Link>
            </div>
            
            <div className="bg-indigo-900 p-10 rounded-3xl border border-indigo-800 shadow-xl text-white relative">
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-emerald-400 to-emerald-500 text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg">الأكثر شهرة</div>
              <h3 className="text-2xl font-bold">الباقة الاحترافية</h3>
              <p className="text-indigo-200 mt-2 mb-6">للمراكز والمعلمين المحترفين</p>
              <div className="text-5xl font-extrabold mb-8">20$ <span className="text-lg text-indigo-300 font-normal">/ شهرياً</span></div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center text-indigo-100"><span className="text-emerald-400 ml-2">✔️</span> عدد طلاب غير محدود</li>
                <li className="flex items-center text-indigo-100"><span className="text-emerald-400 ml-2">✔️</span> طباعة البطاقات والشهادات</li>
                <li className="flex items-center text-indigo-100"><span className="text-emerald-400 ml-2">✔️</span> رسائل واتساب غير محدودة</li>
              </ul>
              <Link to="/register" className="block text-center w-full bg-emerald-500 text-white font-bold py-3 rounded-xl hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/30">اشترك الآن</Link>
            </div>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-10">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-500">
          <p>© {new Date().getFullYear()} TeacherSaaS. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </div>
  );
}
