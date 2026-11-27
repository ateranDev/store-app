const tones = {
  emerald: "bg-brand-50 text-brand-700 ring-brand-100",
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  red: "bg-rose-50 text-rose-700 ring-rose-100",
  sky: "bg-sky-50 text-sky-700 ring-sky-100",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};

const dots = {
  emerald: "bg-brand-500",
  brand: "bg-brand-500",
  amber: "bg-amber-500",
  red: "bg-rose-500",
  sky: "bg-sky-500",
  slate: "bg-slate-400",
};

function Badge({ children, color = "slate", dot = false }) {
  const tono = tones[color] || tones.slate;
  return (
    <span className={`ui-chip ring-1 ring-inset ${tono}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dots[color] || dots.slate}`} />}
      {children}
    </span>
  );
}

export default Badge;
