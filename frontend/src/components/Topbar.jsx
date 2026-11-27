import { useMemo } from "react";
import { Menu, ChevronsRight, CalendarDays } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

function Topbar({ titulo, onOpenMenu, onExpandSidebar, sidebarCollapsed }) {
  const hoy = useMemo(
    () =>
      new Date().toLocaleDateString("es-ES", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    [],
  );

  return (
    <div className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-3 border-b border-slate-200/70 bg-canvas/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenMenu}
          className="ui-icon-btn lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu size={18} />
        </button>
        {sidebarCollapsed && (
          <button
            type="button"
            onClick={onExpandSidebar}
            className="ui-icon-btn hidden lg:inline-flex"
            aria-label="Expandir menú"
            title="Expandir menú"
          >
            <ChevronsRight size={17} />
          </button>
        )}
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
           Mi Negocio / Panel
          </p>
          <p className="truncate text-sm font-semibold text-slate-800">{titulo}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <ThemeToggle />
        <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium capitalize text-slate-500 sm:inline-flex">
          <CalendarDays size={13} className="text-brand-500" />
          {hoy}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-[11px] font-bold text-white">
          MN
        </span>
      </div>
    </div>
  );
}

export default Topbar;
