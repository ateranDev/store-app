function StatCard({ icon: Icon, label, value, color = 'emerald' }) {
  const colors = {
    emerald: 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20',
    amber: 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/20',
    sky: 'bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/20',
    red: 'bg-red-500/15 text-red-400 ring-1 ring-red-500/20',
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 flex items-center gap-4 backdrop-blur-sm">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="text-xl font-bold text-slate-100">{value}</p>
      </div>
    </div>
  );
}

export default StatCard;