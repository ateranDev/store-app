import { Search, X, LoaderCircle } from "lucide-react";

export function PageHeader({ eyebrow, title, subtitle, icon: Icon, actions }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3.5">
        {Icon && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-200/70 bg-brand-50 text-brand-700">
            <Icon size={21} strokeWidth={1.8} />
          </div>
        )}
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-600">
              {eyebrow}
            </p>
          )}
          <h1 className="truncate text-[22px] font-bold tracking-tight text-slate-900 sm:text-2xl">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ children, className = "", padded = true, hover = false, ...props }) {
  return (
    <section
      className={`ui-card ${hover ? "ui-card-hover" : ""} ${padded ? "p-5" : ""} ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

export function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-sm font-semibold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, className = "", icon: Icon = Search }) {
  return (
    <div className={`relative ${className}`}>
      <Icon
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="ui-input pl-10 pr-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors duration-200 hover:text-slate-700"
          aria-label="Limpiar búsqueda"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-300">
        <Icon size={26} strokeWidth={1.6} />
      </div>
      <p className="font-semibold text-slate-700">{title}</p>
      {description && <p className="mt-1 max-w-xs text-xs text-slate-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Cargando..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-slate-400">
      <LoaderCircle size={22} className="animate-spin text-brand-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function Segmented({ options, value, onChange, className = "" }) {
  return (
    <div className={`inline-flex items-center gap-0.5 rounded-xl bg-slate-100/80 p-1 ${className}`}>
      {options.map((option) => {
        const activo = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`ui-chip transition-[background-color,color,box-shadow] duration-200 ${
              activo
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
            aria-pressed={activo}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, children, hint, error, className = "" }) {
  return (
    <div className={className}>
      {label && <span className="ui-label">{label}</span>}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

const avatarTones = {
  brand: "bg-brand-50 text-brand-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-700",
  slate: "bg-slate-100 text-slate-600",
};

export function Avatar({ nombre = "?", tone = "brand", className = "" }) {
  return (
    <span className={`ui-avatar ${avatarTones[tone] || avatarTones.brand} ${className}`}>
      {String(nombre).charAt(0).toUpperCase()}
    </span>
  );
}

export function InfoRow({ label, value, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`text-right tabular-nums ${strong ? "font-semibold text-slate-900" : "text-slate-700"}`}>
        {value}
      </span>
    </div>
  );
}
