import { NavLink } from "react-router-dom";
import {
  Package,
  Users,
  ShoppingCart,
  Wallet,
  BarChart3,
  Store,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";

const links = [
  { to: "/productos", label: "Productos", icon: Package },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/ventas", label: "Ventas", icon: ShoppingCart },
  { to: "/fiados", label: "Fiados", icon: Wallet },
  { to: "/reportes", label: "Reportes", icon: BarChart3 },
];

function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur-xl transition-[width,transform] duration-300 ease-out lg:translate-x-0 ${
        collapsed ? "lg:w-[84px]" : "lg:w-[264px]"
      } ${mobileOpen ? "w-[264px] translate-x-0 shadow-2xl" : "w-[264px] -translate-x-full"}`}
    >
      {/* Marca */}
      <div className={`flex h-[72px] shrink-0 items-center border-b border-slate-100 ${collapsed ? "justify-center px-2" : "gap-3 px-5"}`}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
          <Store size={20} strokeWidth={1.9} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900">Mi Negocio</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Panel de control
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          aria-label="Cerrar menú"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navegación */}
      <nav className="ui-scroll flex-1 space-y-1 overflow-y-auto p-3">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onCloseMobile}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center rounded-xl text-sm font-medium transition-[background-color,color,transform] duration-200 ${
                collapsed ? "h-11 justify-center" : "h-11 gap-3 px-3.5"
              } ${
                isActive
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-500" />
                )}
                <Icon
                  size={19}
                  strokeWidth={isActive ? 2.1 : 1.8}
                  className="shrink-0 transition-transform duration-200 group-hover:scale-105"
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Pie */}
      <div className="shrink-0 border-t border-slate-100 p-3">
        {!collapsed && (
          <div className="mb-3 rounded-xl bg-slate-50 px-3.5 py-3">
            <p className="text-[11px] font-semibold text-slate-600">Sistema de inventario</p>
            <p className="mt-0.5 text-[10px] text-slate-400">Versión 1.0 · Pro</p>
          </div>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`flex h-10 w-full items-center rounded-xl text-slate-400 transition-colors duration-200 hover:bg-slate-50 hover:text-slate-700 ${
            collapsed ? "justify-center" : "gap-2.5 px-3.5"
          }`}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
        >
          {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          {!collapsed && <span className="text-xs font-medium">Contraer menú</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
