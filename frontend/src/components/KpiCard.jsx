export default function KpiCard({ icon: Icon, label, value, hint, tone = "paip" }) {
  const tones = {
    paip: "bg-paip-100 text-paip-800",
    low: "bg-green-50 text-status-low",
    mid: "bg-amber-50 text-status-mid",
    high: "bg-red-50 text-status-high",
  };
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${tones[tone]}`}>
        <Icon size={20} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className="text-[13px] text-ink-500 font-medium truncate">{label}</p>
        <p className="text-2xl font-display font-bold text-ink-900 leading-tight mt-0.5">{value}</p>
        {hint && <p className="text-[12px] text-ink-500 mt-1">{hint}</p>}
      </div>
    </div>
  );
}
