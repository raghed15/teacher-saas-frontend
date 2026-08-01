// src/pages/communication/CommunicationPage.jsx
//
// صفحة موحّدة لإدارة التواصل عبر واتساب مع 4 تبويبات:
// - الإعدادات: ربط رقم الواتساب و API Token
// - القوالب: تحرير القوالب الجاهزة (حضور/نتيجة/فاتورة/عام)
// - إرسال جماعي: اختيار طلاب وإرسال رسالة حرة
// - السجل: عرض كل الرسائل المُرسلة سابقًا مع حالتها
//
// ⚠️ ملاحظات:
// 1) عدّل استيراد useToast تحت حسب الاسم الفعلي عندك بـ ToastContext.
// 2) يفترض وجود GET /students يرجع array فيها { id, user: { name }, parent_phone, parent_name }.
//    عدّل fetchStudents إذا شكل البيانات مختلف.

import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
// TODO: عدّل هاد السطر حسب اسم الـ hook الفعلي عندك
import { useToast } from "../../context/ToastContext";

const TABS = [
  { key: "settings", label: "الإعدادات", icon: "⚙️" },
  { key: "templates", label: "القوالب", icon: "📋" },
  { key: "bulk", label: "إرسال جماعي", icon: "📤" },
  { key: "logs", label: "السجل", icon: "🧾" },
];

const TEMPLATE_TYPES = [
  {
    type: "attendance",
    label: "إشعار الحضور/الغياب",
    placeholders: "{student_name} {parent_name} {status} {date}",
    defaultText:
      "عزيزي ولي الأمر، نحيطكم علماً بأن الطالب {student_name} قد تم تسجيله كـ {status} اليوم {date}.",
  },
  {
    type: "exam_result",
    label: "نتيجة امتحان",
    placeholders: "{student_name} {exam_name} {score} {max_score} {status}",
    defaultText:
      "عزيزي ولي الأمر، حصل الطالب {student_name} في امتحان {exam_name} على درجة {score} من {max_score} وتقديره {status}.",
  },
  {
    type: "payment_receipt",
    label: "إيصال دفع",
    placeholders: "{student_name} {amount} {billing_month}",
    defaultText:
      "عزيزي ولي الأمر، تم استلام دفعة بقيمة {amount} لاشتراك الطالب {student_name} لشهر {billing_month}.",
  },
  {
    type: "overdue_invoice",
    label: "تذكير فاتورة متأخرة",
    placeholders: "{student_name} {amount} {billing_month}",
    defaultText:
      "عزيزي ولي الأمر، يرجى سداد اشتراك شهر {billing_month} بقيمة {amount} المستحق على الطالب {student_name}.",
  },
  {
    type: "general",
    label: "رسالة عامة",
    placeholders: "{student_name} {parent_name}",
    defaultText: "مرحباً، رسالة عامة بخصوص الطالب {student_name}.",
  },
];

const STATUS_CONFIG = {
  sent:    { label: "تم الإرسال", icon: "✅", color: "bg-emerald-100 text-emerald-700" },
  failed:  { label: "فشل",        icon: "❌", color: "bg-rose-100 text-rose-700" },
  pending: { label: "قيد الإرسال", icon: "⏳", color: "bg-amber-100 text-amber-700" },
  skipped: { label: "تم التخطي",   icon: "⏭️", color: "bg-gray-100 text-gray-600" },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, icon: "❓", color: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function formatDateTime(v) {
  if (!v) return "—";
  return new Date(v).toLocaleString("ar-EG", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// ═══════════════════════════ تبويب الإعدادات ═══════════════════════════
function SettingsTab({ showToast }) {
  const [form, setForm] = useState({ whatsapp_phone: "", whatsapp_provider: "ultramsg", whatsapp_api_token: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/teacher/profile")
      .then((res) => {
        if (!active) return;
        const t = res.data?.teacher || {};
        setForm({
          whatsapp_phone: t.whatsapp_phone || "",
          whatsapp_provider: t.whatsapp_provider || "ultramsg",
          whatsapp_api_token: t.whatsapp_api_token || "",
        });
      })
      .catch(() => showToast?.("تعذر تحميل إعدادات الواتساب.", "error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [showToast]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/teacher/whatsapp-settings", form);
      showToast?.("تم حفظ إعدادات الواتساب بنجاح.", "success");
    } catch (err) {
      showToast?.(err.response?.data?.message || "تعذر حفظ الإعدادات.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="text-center py-10 text-gray-400">جاري التحميل...</div>;

  const isConfigured = form.whatsapp_phone && form.whatsapp_api_token;

  return (
    <div className="max-w-lg space-y-5">
      <div className={`rounded-xl p-4 text-sm ${isConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
        {isConfigured
          ? "✅ حسابك مربوط بمزوّد واتساب. الرسائل رح تتبعت فعليًا."
          : "⚠️ لسا ما ربطت حساب واتساب. الرسائل رح تنسجل بالسجل كـ 'محاكاة' بدون إرسال فعلي."}
      </div>

      <form onSubmit={handleSave} className="space-y-4 bg-white rounded-xl border border-gray-100 p-5">
        <div>
          <label className="block text-sm text-gray-600 mb-1">مزوّد الخدمة (Provider)</label>
          <select
            value={form.whatsapp_provider}
            onChange={(e) => setForm((f) => ({ ...f, whatsapp_provider: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="ultramsg">UltraMsg</option>
            <option value="custom">مخصص (Custom API)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-600 mb-1">رقم واتساب المرسل</label>
          <input
            type="text"
            dir="ltr"
            placeholder="مثال: 96279xxxxxxx"
            value={form.whatsapp_phone}
            onChange={(e) => setForm((f) => ({ ...f, whatsapp_phone: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-600 mb-1">API Token</label>
          <div className="relative">
            <input
              type={showToken ? "text" : "password"}
              dir="ltr"
              placeholder="التوكن الخاص بمزوّد الخدمة"
              value={form.whatsapp_api_token}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp_api_token: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 pl-16 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="button"
              onClick={() => setShowToken((s) => !s)}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-indigo-600 hover:text-indigo-800"
            >
              {showToken ? "إخفاء" : "إظهار"}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            بتحصل عليه من لوحة تحكم مزوّد الخدمة (مثل UltraMsg). خليه فاضي لو ما بدك تغيّره.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium transition"
        >
          {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
        </button>
      </form>
    </div>
  );
}

// ═══════════════════════════ تبويب القوالب ═══════════════════════════
function TemplatesTab({ showToast }) {
  const [templates, setTemplates] = useState({}); // { type: {message_body, is_active, id} }
  const [loading, setLoading] = useState(true);
  const [savingType, setSavingType] = useState(null);

  useEffect(() => {
    let active = true;
    api.get("/whatsapp/templates")
      .then((res) => {
        if (!active) return;
        const map = {};
        (res.data || []).forEach((t) => { map[t.type] = t; });
        setTemplates(map);
      })
      .catch(() => showToast?.("تعذر تحميل القوالب.", "error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [showToast]);

  async function handleSaveTemplate(type, messageBody, isActive) {
    setSavingType(type);
    try {
      const res = await api.post("/whatsapp/templates", {
        type,
        message_body: messageBody,
        is_active: isActive,
      });
      setTemplates((prev) => ({ ...prev, [type]: res.data }));
      showToast?.("تم حفظ القالب.", "success");
    } catch (err) {
      showToast?.(err.response?.data?.message || "تعذر حفظ القالب.", "error");
    } finally {
      setSavingType(null);
    }
  }

  if (loading) return <div className="text-center py-10 text-gray-400">جاري التحميل...</div>;

  return (
    <div className="space-y-4">
      {TEMPLATE_TYPES.map((tpl) => {
        const existing = templates[tpl.type];
        return (
          <TemplateCard
            key={tpl.type}
            tpl={tpl}
            existing={existing}
            saving={savingType === tpl.type}
            onSave={(body, active) => handleSaveTemplate(tpl.type, body, active)}
          />
        );
      })}
    </div>
  );
}

function TemplateCard({ tpl, existing, saving, onSave }) {
  const [body, setBody] = useState(existing?.message_body ?? tpl.defaultText);
  const [isActive, setIsActive] = useState(existing?.is_active ?? true);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setBody(existing?.message_body ?? tpl.defaultText);
    setIsActive(existing?.is_active ?? true);
    setDirty(false);
  }, [existing, tpl.defaultText]);

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-gray-800">{tpl.label}</h3>
        <label className="flex items-center gap-1.5 text-sm text-gray-500 cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => { setIsActive(e.target.checked); setDirty(true); }}
          />
          مفعّل
        </label>
      </div>
      <p className="text-xs text-gray-400 mb-2">المتغيرات المتاحة: {tpl.placeholders}</p>
      <textarea
        value={body}
        onChange={(e) => { setBody(e.target.value); setDirty(true); }}
        rows={3}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
      />
      <div className="flex justify-end mt-2">
        <button
          onClick={() => { onSave(body, isActive); setDirty(false); }}
          disabled={!dirty || saving}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition"
        >
          {saving ? "جاري الحفظ..." : "حفظ"}
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════ تبويب الإرسال الجماعي ═══════════════════════════
function BulkSendTab({ showToast }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState(null);

  useEffect(() => {
    let active = true;
    api.get("/students")
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : res.data.data ?? [];
        setStudents(list);
      })
      .catch(() => showToast?.("تعذر تحميل قائمة الطلاب.", "error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [showToast]);

  const filtered = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.trim().toLowerCase();
    return students.filter((s) => (s.user?.name || "").toLowerCase().includes(q));
  }, [students, search]);

  function toggleStudent(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleSelectAllVisible() {
    setSelected((prev) => {
      const next = new Set(prev);
      const allSelected = filtered.every((s) => next.has(s.id));
      filtered.forEach((s) => (allSelected ? next.delete(s.id) : next.add(s.id)));
      return next;
    });
  }

  async function handleSend() {
    if (selected.size === 0) {
      showToast?.("اختر طالبًا واحدًا على الأقل.", "error");
      return;
    }
    if (!message.trim()) {
      showToast?.("اكتب نص الرسالة.", "error");
      return;
    }
    setSending(true);
    setResults(null);
    try {
      const res = await api.post("/whatsapp/send-bulk", {
        student_ids: Array.from(selected),
        message,
      });
      setResults(res.data.results || []);
      showToast?.("تم إرسال الرسائل.", "success");
    } catch (err) {
      showToast?.(err.response?.data?.message || "تعذر إرسال الرسائل.", "error");
    } finally {
      setSending(false);
    }
  }

  if (loading) return <div className="text-center py-10 text-gray-400">جاري التحميل...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* اختيار الطلاب */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-800">اختر الطلاب ({selected.size})</h3>
          <button onClick={toggleSelectAllVisible} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
            تحديد/إلغاء الكل
          </button>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الطالب..."
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
          {filtered.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">لا يوجد طلاب مطابقين</p>
          ) : (
            filtered.map((s) => (
              <label key={s.id} className="flex items-center gap-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selected.has(s.id)}
                  onChange={() => toggleStudent(s.id)}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{s.user?.name || "—"}</p>
                  <p className="text-xs text-gray-400">{s.parent_phone || "لا يوجد رقم ولي أمر"}</p>
                </div>
              </label>
            ))
          )}
        </div>
      </div>

      {/* الرسالة والإرسال */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 flex flex-col">
        <h3 className="font-semibold text-gray-800 mb-3">نص الرسالة</h3>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          placeholder="اكتب رسالتك هون... (رسالة موحّدة تُرسل لكل من اخترتهم، بدون متغيرات ديناميكية)"
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button
          onClick={handleSend}
          disabled={sending}
          className="mt-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-2.5 rounded-xl font-medium transition"
        >
          {sending ? "جاري الإرسال..." : `إرسال إلى ${selected.size} طالب`}
        </button>

        {results && (
          <div className="mt-4 space-y-1.5 max-h-56 overflow-y-auto">
            <p className="text-sm font-medium text-gray-700 mb-1">نتيجة الإرسال:</p>
            {results.map((r) => {
              const student = students.find((s) => s.id === r.student_id);
              return (
                <div key={r.student_id} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                  <span className="text-gray-700 truncate">{student?.user?.name || `طالب #${r.student_id}`}</span>
                  <StatusBadge status={r.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════ تبويب السجل ═══════════════════════════
function LogsTab({ showToast }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {};
    if (statusFilter !== "all") params.status = statusFilter;
    api.get("/whatsapp/logs", { params })
      .then((res) => { if (active) setLogs(res.data || []); })
      .catch(() => showToast?.("تعذر تحميل السجل.", "error"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, showToast]);

  const filtered = useMemo(() => {
    if (!search.trim()) return logs;
    const q = search.trim().toLowerCase();
    return logs.filter((l) =>
      (l.student?.user?.name || "").toLowerCase().includes(q) ||
      (l.recipient_phone || "").includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الطالب أو الرقم..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        >
          <option value="all">كل الحالات</option>
          <option value="sent">تم الإرسال</option>
          <option value="failed">فشل</option>
          <option value="pending">قيد الإرسال</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-400">جاري التحميل...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-10 text-center text-gray-400">
          لا توجد رسائل مطابقة
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-50">
          {filtered.map((log) => (
            <div key={log.id} className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-800">
                    {log.student?.user?.name || "بدون طالب مرتبط"}
                  </p>
                  <span className="text-xs text-gray-400" dir="ltr">{log.recipient_phone}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">{log.message_body}</p>
                {log.status === "failed" && log.error_message && (
                  <p className="text-xs text-rose-500 mt-1">خطأ: {log.error_message}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">{formatDateTime(log.created_at)} · {log.message_type}</p>
              </div>
              <StatusBadge status={log.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════ الصفحة الرئيسية ═══════════════════════════
export default function CommunicationPage() {
  const { showToast } = useToast(); // TODO: عدّل حسب الـ API الفعلي لـ ToastContext
  const [activeTab, setActiveTab] = useState("settings");

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">التواصل مع الطلاب (واتساب)</h1>
        <p className="text-gray-500 text-sm mt-1">اربط حسابك، جهّز القوالب، وابعت رسائل لأولياء الأمور</p>
      </div>

      <div className="flex gap-2 border-b border-gray-200 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      <div>
        {activeTab === "settings" && <SettingsTab showToast={showToast} />}
        {activeTab === "templates" && <TemplatesTab showToast={showToast} />}
        {activeTab === "bulk" && <BulkSendTab showToast={showToast} />}
        {activeTab === "logs" && <LogsTab showToast={showToast} />}
      </div>
    </div>
  );
}