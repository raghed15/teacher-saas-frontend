const TONES = {
  indigo: "bg-indigo-500",
  rose: "bg-rose-500",
};

export default function CategoryBars({ data = [], tone = "indigo" }) {
  if (!data || data.length === 0) {
    return <p className="text-sm text-gray-400">لا توجد بيانات</p>;
  }
  const max = Math.max(...data.map((d) => Number(d.total)));
  return (
    <div className="space-y-3">
      {data.map((item, i) => (
        <div key={i}>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-700">{item.category}</span>
            <span className="text-gray-500">{Number(item.total).toLocaleString()} د.أ</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${TONES[tone]}`}
              style={{ width: `${max ? (Number(item.total) / max) * 100 : 0}%` }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
}