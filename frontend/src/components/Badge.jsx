function Badge({ children, color = 'slate' }) {
  const colors = {
    emerald: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/20',
    amber: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/20',
    red: 'bg-red-500/15 text-red-300 ring-1 ring-red-500/20',
    slate: 'bg-slate-700/60 text-slate-300 ring-1 ring-slate-600/40',
  };

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${colors[color]}`}>
      {children}
    </span>
  );
}

export default Badge;