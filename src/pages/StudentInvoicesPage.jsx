// src/pages/StudentInvoicesPage.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

function formatDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("ar-EG", {
    year: "numeric", month: "short", day: "numeric",
  });
}

function formatMoney(v) {
  if (v === null || v === undefined) return "—";
  return Number(v).toLocaleString("ar-EG", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function formatBillingMonth(v) {
  // v شكلها "2026-06"
  if (!v) return "—";
  const [year, month] = v.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString("ar-EG", { year: "numeric", month: "long" });
}

function isOverdue(invoice) {
  if (invoice.status === "paid") return false;
  if (!invoice.due_date) return false;
  return new Date(invoice.due_date) < new Date(new Date().toDateString());
}

const STATUS_CONFIG = {
  paid:            { label: "مدفوعة بالكامل", icon: "✅", color: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" },
  partially_paid:  { label: "مدفوعة جزئياً",   icon: "🟡", color: "bg-amber-100 text-amber-700",     bar: "bg-amber-500"   },
  unpaid:          { label: "غير مدفوعة",      icon: "⏳", color: "bg-gray-100 text-gray-600",       bar: "bg-gray-400"    },
};

function StatusBadge({ invoice }) {
  const overdue = isOverdue(invoice);
  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
        ⚠️ متأخرة
      </span>
    );
  }
  const cfg = STATUS_CONFIG[invoice.status] ?? { label: invoice.status, icon: "❓", color: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xl shrink-0 ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-xl font-bold text-gray-800">{value}</p>
      </div>
    </div>
  );
}

// ─── نافذة تفاصيل الفاتورة + سجل الدفعات ─────────────────────────────
function InvoiceDetailModal({ invoice, onClose }) {
  if (!invoice) return null;
  const payments = invoice.payments || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-lg border border-gray-100 w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              فاتورة {formatBillingMonth(invoice.billing_month)}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {invoice.group?.name || "—"} · تاريخ الاستحقاق {formatDate(invoice.due_date)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
            aria-label="إغلاق"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4 space-y-3 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">الحالة</span>
            <StatusBadge invoice={invoice} />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">قيمة الاشتراك</span>
            <span className="text-sm text-gray-700">{formatMoney(invoice.amount)} د.أ</span>
          </div>

          {Number(invoice.discount) > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">الخصم</span>
              <span className="text-sm text-emerald-600">- {formatMoney(invoice.discount)} د.أ</span>
            </div>
          )}

          {Number(invoice.tax) > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">الضريبة</span>
              <span className="text-sm text-gray-700">+ {formatMoney(invoice.tax)} د.أ</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-sm font-medium text-gray-700">الإجمالي</span>
            <span className="text-base font-bold text-gray-800">{formatMoney(invoice.total_amount)} د.أ</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">المدفوع</span>
            <span className="text-sm font-medium text-emerald-600">{formatMoney(invoice.paid_amount)} د.أ</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">المتبقي</span>
            <span className={`text-sm font-bold ${Number(invoice.remaining_amount) > 0 ? "text-rose-600" : "text-emerald-600"}`}>
              {formatMoney(invoice.remaining_amount)} د.أ
            </span>
          </div>

          {payments.length > 0 && (
            <div className="pt-3 border-t border-gray-100">
              <p className="text-sm font-medium text-gray-700 mb-2">سجل الدفعات</p>
              <ul className="space-y-2">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-sm bg-gray-50 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-gray-700">{formatDate(p.payment_date)}</p>
                      <p className="text-xs text-gray-400">{p.payment_method}</p>
                    </div>
                    <span className="font-medium text-emerald-600">{formatMoney(p.amount)} د.أ</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudentInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/student/invoices")
      .then((res) => { if (active) setInvoices(res.data || []); })
      .catch(() => { if (active) setError("حدث خطأ أثناء تحميل فواتيرك"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      if (statusFilter === "overdue" && !isOverdue(inv)) return false;
      if (statusFilter !== "all" && statusFilter !== "overdue" && inv.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const month = formatBillingMonth(inv.billing_month).toLowerCase();
        const group = inv.group?.name?.toLowerCase() ?? "";
        if (!month.includes(q) && !group.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, search, statusFilter]);

  // تجميع حسب المجموعة
  const grouped = useMemo(() => {
    const map = {};
    filtered.forEach((inv) => {
      const gid = inv.group?.id ?? "بدون مجموعة";
      const gname = inv.group?.name ?? "بدون مجموعة";
      if (!map[gid]) map[gid] = { name: gname, items: [] };
      map[gid].items.push(inv);
    });
    return map;
  }, [filtered]);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-400">جاري التحميل...</div>;
  }
  if (error) {
    return <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg p-4">{error}</div>;
  }

  const paidCount = invoices.filter((i) => i.status === "paid").length;
  const overdueCount = invoices.filter((i) => isOverdue(i)).length;
  const totalRemaining = invoices.reduce((sum, i) => sum + Number(i.remaining_amount || 0), 0);

  const groupIds = Object.keys(grouped);

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">فواتيري</h1>
        <p className="text-gray-500 text-sm mt-1">كل فواتيرك ومدفوعاتك</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="فواتير مدفوعة" value={paidCount} icon="✅" color="bg-emerald-50 text-emerald-600" />
        <StatCard label="فواتير متأخرة" value={overdueCount} icon="⚠️" color="bg-rose-50 text-rose-600" />
        <StatCard label="إجمالي المتبقي عليّ" value={`${formatMoney(totalRemaining)} د.أ`} icon="💰" color="bg-amber-50 text-amber-600" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بالشهر أو المجموعة..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option value="all">كل الحالات</option>
          <option value="paid">مدفوعة</option>
          <option value="partially_paid">مدفوعة جزئياً</option>
          <option value="unpaid">غير مدفوعة</option>
          <option value="overdue">متأخرة</option>
        </select>
      </div>

      {invoices.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد فواتير بعد
        </div>
      ) : groupIds.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-400">
          لا توجد فواتير مطابقة لبحثك
        </div>
      ) : (
        groupIds.map((gid) => {
          const group = grouped[gid];
          return (
            <div key={gid} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-800 mb-4">{group.name}</h2>
              <ul className="divide-y divide-gray-50">
                {group.items.map((inv) => (
                  <li key={inv.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-gray-800 font-medium">{formatBillingMonth(inv.billing_month)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        استحقاق {formatDate(inv.due_date)} · {formatMoney(inv.total_amount)} د.أ
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge invoice={inv} />
                      <button
                        onClick={() => setSelected(inv)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                      >
                        👁️ التفاصيل
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}

      <InvoiceDetailModal invoice={selected} onClose={() => setSelected(null)} />
    </div>
  );
}