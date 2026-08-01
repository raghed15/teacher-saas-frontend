import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err) {
      setErrors(err.response?.data?.errors ?? { general: ["حدث خطأ، حاول مرة أخرى"] });
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: "name", label: "الاسم الكامل", type: "text", placeholder: "محمد أحمد" },
    { name: "email", label: "البريد الإلكتروني", type: "email", placeholder: "example@email.com" },
    { name: "password", label: "كلمة المرور", type: "password", placeholder: "••••••••" },
    { name: "password_confirmation", label: "تأكيد كلمة المرور", type: "password", placeholder: "••••••••" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-sm w-full max-w-sm">
        <h2 className="text-2xl font-bold text-primary-700 mb-6">إنشاء حساب</h2>

        {errors.general && (
          <p className="text-red-600 text-sm mb-4">{errors.general[0]}</p>
        )}

        {fields.map(({ name, label, type, placeholder }) => (
          <div key={name} className="mb-4">
            <label className="block text-sm text-slate-600 mb-1">{label}</label>
            <input
              type={type}
              name={name}
              value={form[name]}
              onChange={handleChange}
              placeholder={placeholder}
              required
              className="w-full border rounded-lg px-3 py-2 outline-primary-500"
            />
            {errors[name] && (
              <p className="text-red-600 text-xs mt-1">{errors[name][0]}</p>
            )}
          </div>
        ))}

        <button
          disabled={loading}
          className="w-full bg-primary-600 text-white rounded-lg py-2 font-medium hover:bg-primary-700 disabled:opacity-50 mt-2"
        >
          {loading ? "جارٍ الإنشاء..." : "إنشاء الحساب"}
        </button>

        <p className="text-center text-sm text-slate-500 mt-4">
          لديك حساب بالفعل؟{" "}
          <Link to="/login" className="text-primary-600 hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </form>
    </div>
  );
}