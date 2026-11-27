import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const titulos = {
  "/productos": "Productos",
  "/clientes": "Clientes",
  "/ventas": "Ventas",
  "/fiados": "Fiados",
  "/reportes": "Reportes",
};

function MainLayout({ children }) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const titulo = titulos[pathname] || "Panel";

  useEffect(() => {
    document.title = `${titulo} · Mi Negocio`;
  }, [titulo]);

  return (
    <div
      className={`min-h-screen bg-canvas transition-[padding] duration-300 ease-out ${
        collapsed ? "lg:pl-[84px]" : "lg:pl-[264px]"
      }`}
    >
      {mobileOpen && (
        <button
          type="button"
          className="animate-fade fixed inset-0 z-30 bg-slate-950/30 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar menú"
        />
      )}

      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((valor) => !valor)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="min-h-screen">
        <Topbar
          titulo={titulo}
          onOpenMenu={() => setMobileOpen(true)}
          onExpandSidebar={() => setCollapsed(false)}
          sidebarCollapsed={collapsed}
        />
        <main className="mx-auto w-full max-w-[1600px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
          {/* La key reinicia SOLO la animación de entrada al cambiar de ruta. */}
          <div key={pathname} className="animate-page">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
