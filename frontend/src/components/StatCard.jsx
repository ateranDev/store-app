const tones = {
  emerald: "bg-brand-50 text-brand-700 ring-brand-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  sky: "bg-sky-50 text-sky-700 ring-sky-100",
  red: "bg-rose-50 text-rose-700 ring-rose-100",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};

const bars = {
  emerald: "bg-brand-500",
  amber: "bg-amber-500",
  sky: "bg-sky-500",
  red: "bg-rose-500",
  slate: "bg-slate-400",
};

function StatCard({ icon: Icon, label, value, hint, color = "emerald" }) {
  return (
    <div className="ui-card ui-card-hover relative overflow-hidden p-5">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${bars[color] || bars.emerald} opacity-70`} />
      <div className="flex items-start gap-3.5">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[color] || tones.emerald}`}>
          <Icon size={19} strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
            {label}
          </p>
          <p className="mt-1 truncate text-xl font-bold tracking-tight tabular-nums text-slate-900">
            {value}
          </p>
          {hint && <p className="mt-0.5 truncate text-[11px] text-slate-400">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

export default StatCard;
