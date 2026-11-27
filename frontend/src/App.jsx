import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import { LoadingState } from "./components/ui";

// Cada módulo se descarga cuando se visita. Reportes (recharts) deja de
// engordar el bundle inicial: antes el JS era ~723 kB, ahora se divide.
const ProductosPage = lazy(() => import("./pages/ProductosPage"));
const ClientesPage = lazy(() => import("./pages/ClientesPage"));
const VentasPage = lazy(() => import("./pages/VentasPage"));
const FiadosPage = lazy(() => import("./pages/FiadosPage"));
const ReportesPage = lazy(() => import("./pages/ReportesPage"));

function App() {
  return (
    <BrowserRouter>
      <MainLayout>
        <Suspense
          fallback={
            <div className="ui-card">
              <LoadingState label="Cargando módulo..." />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Navigate to="/productos" replace />} />
            <Route path="/productos" element={<ProductosPage />} />
            <Route path="/clientes" element={<ClientesPage />} />
            <Route path="/ventas" element={<VentasPage />} />
            <Route path="/fiados" element={<FiadosPage />} />
            <Route path="/reportes" element={<ReportesPage />} />
          </Routes>
        </Suspense>
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;
