import { NavLink } from 'react-router-dom';
import { Package, Users, ShoppingCart, Wallet, BarChart3, Store } from 'lucide-react';

const links = [
  { to: '/productos', label: 'Productos', icon: Package },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/ventas', label: 'Ventas', icon: ShoppingCart },
  { to: '/fiados', label: 'Fiados', icon: Wallet },
  { to: '/reportes', label: 'Reportes', icon: BarChart3 },
];

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-20 flex h-screen w-64 flex-col border-r border-slate-800/80 bg-slate-950/90 text-slate-200 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-800/80">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20">
          <Store size={20} />
        </div>
        <div>
          <span className="block text-base font-semibold text-white">Store</span>
          <span className="text-xs text-slate-500">Inventario y ventas</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/20'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-6 py-4 border-t border-slate-800/80 text-xs text-slate-500">
        Sistema de inventario v1.0
      </div>
    </aside>
  );
}

export default Sidebar;