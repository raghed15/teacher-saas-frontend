import { useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function Field({ label, error, children, required }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function Input({ error, ...props }) {
  return (
    <input
      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${
        error
          ? "border-red-300 focus:ring-red-200"
          : "border-gray-200 focus:ring-indigo-200 focus:border-indigo-400"
      }`}
      {...props}
    />
  );
}

const ROLE_LABELS = {
  teacher: "معلم",
  assistant: "مساعد",
  admin: "مدير",
  student: "طالب",
};

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const role = user?.role;

  // ─── قسم البيانات الشخصية ──────────────────────────────────────────────────
  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  const setProfileField = (field, value) => {
    setProfileForm((f) => ({ ...f, [field]: value }));
    setProfileErrors((e) => ({ ...e, [field]: undefined }));
    setProfileSuccess(false);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!profileForm.name.trim()) newErrors.name = "الاسم مطلوب";
    if (!profileForm.email.trim()) newErrors.email = "البريد الإلكتروني مطلوب";
    if (Object.keys(newErrors).length) { setProfileErrors(newErrors); return; }

    setProfileSaving(true);
    setProfileErrors({});
    try {
      await api.put("/user/profile", profileForm);
      await refreshUser();
      setProfileSuccess(true);
    } catch (err) {
      const serverErrors = err.response?.data?.errors ?? {};
      const flat = Object.fromEntries(
        Object.entries(serverErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
      );
      setProfileErrors(flat);
    } finally {
      setProfileSaving(false);
    }
  };

  // ─── قسم تغيير كلمة المرور ─────────────────────────────────────────────────
  const [passForm, setPassForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [passErrors, setPassErrors] = useState({});
  const [passSaving, setPassSaving] = useState(false);
  const [passSuccess, setPassSuccess] = useState(false);

  const setPassField = (field, value) => {
    setPassForm((f) => ({ ...f, [field]: value }));
    setPassErrors((e) => ({ ...e, [field]: undefined }));
    setPassSuccess(false);
  };

  const handlePassSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!passForm.current_password) newErrors.current_password = "كلمة المرور الحالية مطلوبة";
    if (!passForm.password) newErrors.password = "كلمة المرور الجديدة مطلوبة";
    if (passForm.password.length < 8) newErrors.password = "يجب أن تكون 8 أحرف على الأقل";
    if (passForm.password !== passForm.password_confirmation)
      newErrors.password_confirmation = "كلمتا المرور غير متطابقتين";
    if (Object.keys(newErrors).length) { setPassErrors(newErrors); return; }

    setPassSaving(true);
    setPassErrors({});
    try {
      await api.post("/user/change-password", passForm);
      setPassForm({ current_password: "", password: "", password_confirmation: "" });
      setPassSuccess(true);
    } catch (err) {
      const serverErrors = err.response?.data?.errors ?? {};
      const flat = Object.fromEntries(
        Object.entries(serverErrors).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
      );
      // رسالة خطأ كلمة المرور الحالية الشائعة
      if (err.response?.data?.message) {
        flat.current_password = err.response.data.message;
      }
      setPassErrors(flat);
    } finally {
      setPassSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl font-bold shrink-0">
          {user?.name?.charAt(0) ?? "؟"}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">{user?.name}</h1>
          <span className="inline-block text-xs font-medium px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 mt-1">
            {ROLE_LABELS[role] ?? role}
          </span>
        </div>
      </div>

      {/* قسم البيانات الشخصية */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">البيانات الشخصية</h2>
          <p className="text-sm text-gray-500 mt-0.5">تعديل الاسم والبريد الإلكتروني ورقم الهاتف</p>
        </div>

        <form onSubmit={handleProfileSubmit}>
          <div className="px-6 py-5 space-y-4">
            {profileSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg px-4 py-2 text-sm">
                ✅ تم حفظ البيانات بنجاح
              </div>
            )}

            <Field label="الاسم الكامل" error={profileErrors.name} required>
              <Input
                value={profileForm.name}
                onChange={(e) => setProfileField("name", e.target.value)}
                placeholder="الاسم الكامل"
                error={profileErrors.name}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="البريد الإلكتروني" error={profileErrors.email} required>
                <Input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileField("email", e.target.value)}
                  placeholder="example@email.com"
                  error={profileErrors.email}
                  dir="ltr"
                />
              </Field>
              <Field label="رقم الهاتف" error={profileErrors.phone}>
                <Input
                  value={profileForm.phone}
                  onChange={(e) => setProfileField("phone", e.target.value)}
                  placeholder="07xxxxxxxxx"
                  error={profileErrors.phone}
                  dir="ltr"
                />
              </Field>
            </div>
          </div>

          <div className="flex justify-end px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
            <button
              type="submit"
              disabled={profileSaving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {profileSaving && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {profileSaving ? "جاري الحفظ..." : "حفظ التعديلات"}
            </button>
          </div>
        </form>
      </div>

      {/* قسم تغيير كلمة المرور */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">تغيير كلمة المرور</h2>
          <p className="text-sm text-gray-500 mt-0.5">يجب إدخال كلمة المرور الحالية للتأكيد</p>
        </div>

        <form onSubmit={handlePassSubmit}>
          <div className="px-6 py-5 space-y-4">
            {passSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg px-4 py-2 text-sm">
                ✅ تم تغيير كلمة المرور بنجاح
              </div>
            )}

            <Field label="كلمة المرور الحالية" error={passErrors.current_password} required>
              <Input
                type="password"
                value={passForm.current_password}
                onChange={(e) => setPassField("current_password", e.target.value)}
                placeholder="••••••••"
                error={passErrors.current_password}
                dir="ltr"
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="كلمة المرور الجديدة" error={passErrors.password} required>
                <Input
                  type="password"
                  value={passForm.password}
                  onChange={(e) => setPassField("password", e.target.value)}
                  placeholder="8 أحرف على الأقل"
                  error={passErrors.password}
                  dir="ltr"
                />
              </Field>
              <Field label="تأكيد كلمة المرور" error={passErrors.password_confirmation} required>
                <Input
                  type="password"
                  value={passForm.password_confirmation}
                  onChange={(e) => setPassField("password_confirmation", e.target.value)}
                  placeholder="••••••••"
                  error={passErrors.password_confirmation}
                  dir="ltr"
                />
              </Field>
            </div>
          </div>

          <div className="flex justify-end px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
            <button
              type="submit"
              disabled={passSaving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 flex items-center gap-2"
            >
              {passSaving && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {passSaving ? "جاري التغيير..." : "تغيير كلمة المرور"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}