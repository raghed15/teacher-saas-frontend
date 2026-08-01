import { useEffect, useState, useCallback, useRef } from "react";
import api from "../../api/axios";
import { usePermissions } from "../../hooks/usePermissions";

function formatCurrency(v) {
  return Number(v || 0).toLocaleString("ar-EG", { maximumFractionDigits: 2 }) + " د.أ";
}
function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
}

const STATUS_MAP = {
  paid:           { label: "مدفوعة",         color: "bg-emerald-100 text-emerald-700" },
  unpaid:         { label: "غير مدفوعة",     color: "bg-red-100 text-red-700" },
  partially_paid: { label: "مدفوعة جزئياً", color: "bg-amber-100 text-amber-700" },
  cancelled:      { label: "ملغاة",          color: "bg-gray-100 text-gray-500" },
};

function Badge({ status }) {
  const s = STATUS_MAP[status] ?? { label: status, color: "bg-gray-100 text-gray-600" };
  return <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span>;
}

function SkeletonRow({ cols = 8 }) {
  return (
    <tr className="border-t border-gray-100 animate-pulse">
      {[...Array(cols)].map((_, i) => (
        <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 rounded w-3/4" /></td>
      ))}
    </tr>
  );
}

function GenerateModal({ groups, onClose, onSaved }) {
  const [form, setForm] = useState({ group_id: "", billing_month: new Date().toISOString().slice(0, 7), due_date: "", discount: 0 });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.group_id || !form.billing_month || !form.due_date) { setError("يرجى تعبئة جميع الحقول المطلوبة"); return; }
    setSaving(true); setError("");
    try {
      const { data } = await api.post(`/invoices/groups/${form.group_id}/generate`, {
        billing_month: form.billing_month, due_date: form.due_date, discount: Number(form.discount) || 0,
      });
      setResult(data);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل إنشاء الفواتير");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">إنشاء فواتير للمجموعة</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        {result ? (
          <div className="space-y-3">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
              <p className="text-emerald-700 font-semibold text-lg">✓ تم إنشاء {result.created_count} فاتورة</p>
              {result.skipped_count > 0 && <p className="text-sm text-emerald-600 mt-1">تم تخطي {result.skipped_count} (موجودة مسبقاً)</p>}
            </div>
            <button onClick={onClose} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm font-medium">إغلاق</button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">المجموعة *</label>
                <select value={form.group_id} onChange={(e) => set("group_id", e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
                  <option value="">— اختر مجموعة —</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name} ({formatCurrency(g.monthly_price)})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">شهر الفوترة *</label>
                  <input type="month" value={form.billing_month} onChange={(e) => set("billing_month", e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">تاريخ الاستحقاق *</label>
                  <input type="date" value={form.due_date} onChange={(e) => set("due_date", e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">خصم (اختياري)</label>
                <input type="number" min={0} value={form.discount} onChange={(e) => set("discount", e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
              </div>
            </div>
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <div className="flex gap-3 pt-1">
              <button onClick={onClose} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50">إلغاء</button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50">
                {saving ? "جاري الإنشاء..." : "إنشاء الفواتير"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function InvoiceForm({ invoice, students, groups, onClose, onSaved }) {
  const [form, setForm] = useState({
    student_id:    invoice?.student_id    ?? "",
    group_id:      invoice?.group_id      ?? "",
    amount:        invoice?.amount        ?? "",
    discount:      invoice?.discount      ?? 0,
    tax:           invoice?.tax           ?? 0,
    due_date:      invoice?.due_date?.slice(0, 10) ?? "",
    billing_month: invoice?.billing_month ?? new Date().toISOString().slice(0, 7),
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.student_id || !form.amount || !form.due_date || !form.billing_month) { setError("يرجى تعبئة جميع الحقول المطلوبة"); return; }
    setSaving(true); setError("");
    try {
      const payload = { ...form, student_id: Number(form.student_id), group_id: form.group_id || null, amount: Number(form.amount), discount: Number(form.discount) || 0, tax: Number(form.tax) || 0 };
      if (invoice?.id) await api.put(`/invoices/${invoice.id}`, payload);
      else             await api.post("/invoices", payload);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const total = Math.max(0, Number(form.amount || 0) - Number(form.discount || 0) + Number(form.tax || 0));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">{invoice ? "تعديل الفاتورة" : "فاتورة جديدة"}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">الطالب *</label>
            <select value={form.student_id} onChange={(e) => set("student_id", e.target.value)} disabled={!!invoice}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white disabled:bg-gray-50">
              <option value="">— اختر طالباً —</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.user?.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">المجموعة (اختياري)</label>
            <select value={form.group_id} onChange={(e) => set("group_id", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
              <option value="">— بدون مجموعة —</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">المبلغ *</label>
              <input type="number" min={0} value={form.amount} onChange={(e) => set("amount", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">الخصم</label>
              <input type="number" min={0} value={form.discount} onChange={(e) => set("discount", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">الضريبة</label>
              <input type="number" min={0} value={form.tax} onChange={(e) => set("tax", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
          </div>
          <div className="bg-indigo-50 rounded-lg px-4 py-2 flex justify-between items-center">
            <span className="text-sm text-indigo-600">الإجمالي</span>
            <span className="font-bold text-indigo-700">{formatCurrency(total)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">شهر الفوترة *</label>
              <input type="month" value={form.billing_month} onChange={(e) => set("billing_month", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">تاريخ الاستحقاق *</label>
              <input type="date" value={form.due_date} onChange={(e) => set("due_date", e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            </div>
          </div>
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50">إلغاء</button>
          <button onClick={handleSubmit} disabled={saving}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50">
            {saving ? "جاري الحفظ..." : "حفظ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PayModal({ invoice, onClose, onSaved }) {
  const [form, setForm] = useState({ amount: invoice.remaining_amount ?? "", payment_method: "cash", payment_date: new Date().toISOString().slice(0, 10), send_whatsapp: false });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handlePay = async () => {
    if (!form.amount || Number(form.amount) <= 0) { setError("أدخل مبلغاً صحيحاً"); return; }
    setSaving(true); setError("");
    try {
      await api.post("/payments", { invoice_id: invoice.id, amount: Number(form.amount), payment_method: form.payment_method, payment_date: form.payment_date, send_whatsapp: form.send_whatsapp });
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message ?? "فشل تسجيل الدفعة");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800">تسجيل دفعة</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">الطالب</span><span className="font-medium">{invoice.student?.user?.name}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">الإجمالي</span><span className="font-medium">{formatCurrency(invoice.total_amount)}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">المتبقي</span><span className="font-bold text-red-600">{formatCurrency(invoice.remaining_amount)}</span></div>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">المبلغ المدفوع *</label>
            <input type="number" min={0.01} max={invoice.remaining_amount} value={form.amount} onChange={(e) => set("amount", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">طريقة الدفع</label>
            <select value={form.payment_method} onChange={(e) => set("payment_method", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
              <option value="cash">نقداً</option>
              <option value="bank_transfer">تحويل بنكي</option>
              <option value="card">بطاقة</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">تاريخ الدفع</label>
            <input type="date" value={form.payment_date} onChange={(e) => set("payment_date", e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
            <input type="checkbox" checked={form.send_whatsapp} onChange={(e) => set("send_whatsapp", e.target.checked)} className="w-4 h-4 accent-indigo-600" />
            إرسال إيصال واتساب
          </label>
        </div>
        {error && <p className="text-red-500 text-xs">{error}</p>}
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm text-gray-600 hover:bg-gray-50">إلغاء</button>
          <button onClick={handlePay} disabled={saving}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50">
            {saving ? "جاري التسجيل..." : "تسجيل الدفعة"}
          </button>
        </div>
      </div>
    </div>
  );
}

const PER_PAGE = 15;

export default function InvoicesPage() {
  const { can } = usePermissions();

  const [invoices,     setInvoices]     = useState([]);
  const [students,     setStudents]     = useState([]);
  const [groups,       setGroups]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showForm,     setShowForm]     = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [editing,      setEditing]      = useState(null);
  const [paying,       setPaying]       = useState(null);
  const [deleting,     setDeleting]     = useState(null);
  const [notifying,    setNotifying]    = useState(null);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterGroup,  setFilterGroup]  = useState("");
  const [page,         setPage]         = useState(1);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, studRes, grpRes] = await Promise.all([api.get("/invoices"), api.get("/students"), api.get("/groups")]);
      if (!mountedRef.current) return;
      setInvoices(invRes.data.data  ?? invRes.data);
      setStudents(studRes.data.data ?? studRes.data);
      setGroups(grpRes.data.data    ?? grpRes.data);
    } catch {
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleDelete = async (inv) => {
    if (!confirm(`حذف الفاتورة #${inv.id}؟`)) return;
    setDeleting(inv.id);
    try {
      await api.delete(`/invoices/${inv.id}`);
      await fetchAll();
    } catch { alert("فشل حذف الفاتورة"); }
    finally { setDeleting(null); }
  };

  const handleNotify = async (inv) => {
    setNotifying(inv.id);
    try {
      await api.post(`/invoices/${inv.id}/notify`);
      alert("تم إرسال الإشعار");
    } catch (err) {
      alert(err.response?.data?.message ?? "فشل الإرسال");
    } finally { setNotifying(null); }
  };

  const filtered = invoices.filter((inv) => {
    const q = search.toLowerCase();
    const matchSearch = !search || inv.student?.user?.name?.toLowerCase().includes(q) || inv.group?.name?.toLowerCase().includes(q) || String(inv.id).includes(q);
    const matchStatus = !filterStatus || inv.status === filterStatus;
    const matchGroup  = !filterGroup  || String(inv.group_id) === filterGroup;
    return matchSearch && matchStatus && matchGroup;
  });

  const totalUnpaid  = invoices.filter((i) => i.status !== "paid" && i.status !== "cancelled").reduce((s, i) => s + Number(i.remaining_amount || 0), 0);
  const totalPaid    = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const countUnpaid  = invoices.filter((i) => i.status === "unpaid").length;
  const countPartial = invoices.filter((i) => i.status === "partially_paid").length;

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">الفواتير</h1>
          <p className="text-sm text-gray-500 mt-0.5">{loading ? "جاري التحميل..." : `${filtered.length} فاتورة`}</p>
        </div>
        {can("manage_invoices") && (
          <div className="flex gap-2">
            <button onClick={() => setShowGenerate(true)}
              className="border border-indigo-200 text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              ⚡ إنشاء للمجموعة
            </button>
            <button onClick={() => { setEditing(null); setShowForm(true); }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              ➕ فاتورة جديدة
            </button>
          </div>
        )}
      </div>

      {!loading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "إجمالي المحصّل",  value: formatCurrency(totalPaid),   color: "bg-emerald-50 text-emerald-700" },
            { label: "إجمالي المتبقي",  value: formatCurrency(totalUnpaid), color: "bg-red-50 text-red-700" },
            { label: "غير مدفوعة",      value: countUnpaid,                 color: "bg-amber-50 text-amber-700" },
            { label: "مدفوعة جزئياً",  value: countPartial,                color: "bg-sky-50 text-sky-700" },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl p-4 text-center ${s.color}`}>
              <p className="text-xl font-bold">{s.value}</p>
              <p className="text-xs mt-1 opacity-75">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap gap-3">
        <input type="text" placeholder="🔍 بحث بالاسم أو رقم الفاتورة..."
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_MAP).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
        </select>
        <select value={filterGroup} onChange={(e) => { setFilterGroup(e.target.value); setPage(1); }}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white">
          <option value="">كل المجموعات</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        {(search || filterStatus || filterGroup) && (
          <button onClick={() => { setSearch(""); setFilterStatus(""); setFilterGroup(""); setPage(1); }}
            className="text-sm text-gray-400 hover:text-gray-600 px-2">✕ مسح</button>
        )}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        {!loading && filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-5xl mb-4">🧾</div>
            <h3 className="text-lg font-semibold text-gray-700 mb-1">لا توجد فواتير</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-500">#</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الطالب</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المجموعة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الشهر</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الإجمالي</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المدفوع</th>
                  <th className="px-4 py-3 font-medium text-gray-500">المتبقي</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الاستحقاق</th>
                  <th className="px-4 py-3 font-medium text-gray-500">الحالة</th>
                  <th className="px-4 py-3 font-medium text-gray-500">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? [...Array(6)].map((_, i) => <SkeletonRow key={i} cols={10} />)
                  : paginated.map((inv) => (
                    <tr key={inv.id} className="border-t border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-400 text-xs">#{inv.id}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{inv.student?.user?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{inv.group?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-600">{inv.billing_month ?? "—"}</td>
                      <td className="px-4 py-3 font-medium text-gray-700">{formatCurrency(inv.total_amount)}</td>
                      <td className="px-4 py-3 text-emerald-600 font-medium">{formatCurrency(inv.paid_amount)}</td>
                      <td className="px-4 py-3 text-red-600 font-medium">{formatCurrency(inv.remaining_amount)}</td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(inv.due_date)}</td>
                      <td className="px-4 py-3"><Badge status={inv.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          {can("manage_invoices") && inv.status !== "paid" && inv.status !== "cancelled" && (
                            <button onClick={() => setPaying(inv)}
                              className="text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
                              💰 دفع
                            </button>
                          )}
                          {can("manage_invoices") && inv.status !== "paid" && (
                            <button onClick={() => handleNotify(inv)} disabled={notifying === inv.id}
                              className="text-xs font-medium text-sky-500 hover:text-sky-700 transition-colors disabled:opacity-40">
                              {notifying === inv.id ? "..." : "📲 تذكير"}
                            </button>
                          )}
                          {can("manage_invoices") && (
                            <button onClick={() => { setEditing(inv); setShowForm(true); }}
                              className="text-xs font-medium text-gray-400 hover:text-amber-600 transition-colors">
                              تعديل
                            </button>
                          )}
                          {can("manage_invoices") && (
                            <button onClick={() => handleDelete(inv)} disabled={deleting === inv.id}
                              className="text-xs font-medium text-gray-400 hover:text-red-600 transition-colors disabled:opacity-40">
                              {deleting === inv.id ? "..." : "حذف"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} من {filtered.length}
            </p>
            <div className="flex gap-1">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40">السابق</button>
              {[...Array(Math.min(totalPages, 7))].map((_, i) => (
                <button key={i} onClick={() => setPage(i + 1)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${page === i + 1 ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                  {i + 1}
                </button>
              ))}
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40">التالي</button>
            </div>
          </div>
        )}
      </div>

      {showGenerate && <GenerateModal groups={groups} onClose={() => setShowGenerate(false)} onSaved={() => { setShowGenerate(false); fetchAll(); }} />}
      {showForm    && <InvoiceForm invoice={editing} students={students} groups={groups} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); fetchAll(); }} />}
      {paying      && <PayModal invoice={paying} onClose={() => setPaying(null)} onSaved={() => { setPaying(null); fetchAll(); }} />}
    </div>
  );
}