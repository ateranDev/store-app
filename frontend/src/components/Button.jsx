function Button({ children, variant = 'primary', className = '', ...props }) {
  const base =
    'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]';

  const variants = {
    primary:
      'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/15 hover:bg-emerald-400',
    secondary:
      'bg-slate-800/70 text-slate-200 border border-slate-700 hover:bg-slate-800 hover:border-slate-600',
    danger:
      'bg-red-500/10 text-red-300 border border-red-500/20 hover:bg-red-500/15 hover:border-red-500/30',
  };

  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export default Button;