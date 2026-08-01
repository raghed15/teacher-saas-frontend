const STYLES = {
  passed: "bg-emerald-50 text-emerald-700",
  failed: "bg-rose-50 text-rose-700",
  absent: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-700",
  unpaid: "bg-rose-50 text-rose-700",
  partial: "bg-amber-50 text-amber-700",
  overdue: "bg-rose-50 text-rose-700",
};

const LABELS = {
  passed: "ناجح",
  failed: "راسب",
  absent: "غائب",
  paid: "مدفوعة",
  unpaid: "غير مدفوعة",
  partial: "جزئي",
  overdue: "متأخرة",
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] ?? "bg-gray-100 text-gray-600";
  const label = LABELS[status] ?? status;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}