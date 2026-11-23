import Sidebar from '../components/Sidebar';

function MainLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.08),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(56,189,248,0.06),_transparent_35%)]" />
      <Sidebar />
      <main className="relative ml-64 p-8">{children}</main>
    </div>
  );
}

export default MainLayout;