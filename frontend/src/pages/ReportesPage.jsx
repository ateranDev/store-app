import { useState, useEffect, useMemo, useCallback } from "react";
import {
  CalendarDays,
  ArrowUpRight,
  ShoppingBag,
  Download,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import * as reportesApi from "../api/reportes";
import Button from "../components/Button";
import StatCard from "../components/StatCard";
import {
  PageHeader,
  Card,
  SectionHeading,
  EmptyState,
  Segmented,
} from "../components/ui";

// Fecha local (no UTC) para que el rango coincida con lo que ve el usuario.
const formatoInput = (fecha) =>
  `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;

const haceDias = (dias) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  return fecha;
};

const cents = (valor) => Math.round(Number(valor || 0) * 100);
const money = (centavos) => `$${(centavos / 100).toFixed(2)}`;

function ReportesPage() {
  const [fechaInicio, setFechaInicio] = useState(() => formatoInput(haceDias(30)));
  const [fechaFin, setFechaFin] = useState(() => formatoInput(new Date()));
  const [rangoActivo, setRangoActivo] = useState(30);

  const [resumen, setResumen] = useState({
    cantidad_ventas: 0,
    total_vendido: 0,
    ganancia_total: 0,
  });
  const [ventasDetalle, setVentasDetalle] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [exportando, setExportando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const cargarReporte = useCallback(async () => {
    setLoading(true);
    setErrorCarga("");
    try {
      const [resumenData, gananciasData] = await Promise.all([
        reportesApi.getResumen(fechaInicio, fechaFin),
        reportesApi.getGananciasPorVenta(fechaInicio, fechaFin),
      ]);
      setResumen(resumenData);
      setVentasDetalle(gananciasData);
    } catch (error) {
      console.error("Error al cargar el reporte:", error);
      setErrorCarga("No se pudo cargar el reporte. Reintentá.");
    } finally {
      setLoading(false);
    }
  }, [fechaInicio, fechaFin]);

  useEffect(() => {
    queueMicrotask(cargarReporte);
  }, [cargarReporte]);

  useEffect(() => {
    if (!aviso || aviso.tipo !== "exito") return undefined;
    const timer = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(timer);
  }, [aviso]);

  const datosGrafico = useMemo(() => {
    const porDia = new Map();

    for (const venta of ventasDetalle) {
      const fecha = new Date(venta.fecha);
      // Clave YYYY-MM-DD: evita mezclar días de años distintos con la misma etiqueta.
      const clave = formatoInput(fecha);
      const existente = porDia.get(clave);
      const ganancia = cents(venta.ganancia);

      if (existente) {
        existente.ganancia += ganancia;
      } else {
        porDia.set(clave, {
          dia: fecha.toLocaleDateString("es-ES", { day: "2-digit", month: "short" }),
          ganancia,
        });
      }
    }

    return [...porDia.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, dato]) => ({ ...dato, ganancia: dato.ganancia / 100 }));
  }, [ventasDetalle]);

  const aplicarRango = (dias) => {
    setFechaInicio(formatoInput(haceDias(dias)));
    setFechaFin(formatoInput(new Date()));
    setRangoActivo(dias);
  };

  const handleExportar = async () => {
    setExportando(true);
    setAviso(null);
    try {
      const blob = await reportesApi.exportarExcel(fechaInicio, fechaFin);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reporte_${fechaInicio}_a_${fechaFin}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setAviso({ tipo: "exito", texto: "Reporte descargado correctamente." });
    } catch (error) {
      console.error("Error al exportar:", error);
      setAviso({
        tipo: "error",
        texto: "No hay ventas en el período o hubo un error al generar el archivo.",
      });
    } finally {
      setExportando(false);
    }
  };

  const ventasOrdenadas = useMemo(
    () =>
      [...ventasDetalle].sort(
        (a, b) => new Date(b.fecha) - new Date(a.fecha),
      ),
    [ventasDetalle],
  );

  return (
    <div className="space-y-5 pb-8">
      {aviso && (
        <div
          role="status"
          className={`animate-fade flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            aviso.tipo === "exito"
              ? "border-brand-200 bg-brand-50 text-brand-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {aviso.tipo === "exito" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span className="flex-1">{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
            <X size={15} />
          </button>
        </div>
      )}

      <PageHeader
        eyebrow="Análisis"
        title="Reportes"
        subtitle="Analizá tus ventas y ganancias por período"
        icon={BarChart3}
        actions={
          <Button variant="dark" onClick={handleExportar} loading={exportando}>
            <Download size={16} /> Exportar Excel
          </Button>
        }
      />

      <Card className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Segmented
            value={rangoActivo}
            onChange={aplicarRango}
            options={[
              { value: 7, label: "7 días" },
              { value: 30, label: "30 días" },
              { value: 90, label: "90 días" },
            ]}
          />
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
            <CalendarDays size={15} className="shrink-0 text-brand-500" />
            <input
              type="date"
              value={fechaInicio}
              onChange={(event) => {
                setFechaInicio(event.target.value);
                setRangoActivo(null);
              }}
              className="w-[118px] bg-transparent text-xs text-slate-700 outline-none"
              aria-label="Fecha desde"
            />
            <span className="text-slate-300">→</span>
            <input
              type="date"
              value={fechaFin}
              onChange={(event) => {
                setFechaFin(event.target.value);
                setRangoActivo(null);
              }}
              className="w-[118px] bg-transparent text-xs text-slate-700 outline-none"
              aria-label="Fecha hasta"
            />
          </div>
        </div>
        <p className="text-xs text-slate-400">
          {fechaInicio} → {fechaFin}
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={TrendingUp}
          label="Ganancia total"
          value={money(cents(resumen.ganancia_total))}
          color="emerald"
        />
        <StatCard
          icon={ShoppingBag}
          label="Total vendido"
          value={money(cents(resumen.total_vendido))}
          color="sky"
        />
        <StatCard
          icon={CheckCircle2}
          label="Ventas realizadas"
          value={resumen.cantidad_ventas}
          color="slate"
        />
      </div>

      <Card>
        <SectionHeading
          title="Evolución de la ganancia"
          subtitle="Ganancia diaria dentro del período seleccionado"
        />
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="ui-skeleton h-40 w-full rounded-xl" />
          </div>
        ) : errorCarga ? (
          <EmptyState
            icon={AlertCircle}
            title={errorCarga}
            action={<Button variant="secondary" onClick={cargarReporte}>Reintentar</Button>}
          />
        ) : datosGrafico.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="Sin datos en este período"
            description="Probá con otro rango de fechas."
          />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={datosGrafico} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorGanancia" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="dia"
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                hide
                tickFormatter={(valor) => `$${valor}`}
              />
              <Tooltip
                cursor={{ stroke: "#e2e8f0", strokeWidth: 1 }}
                formatter={(valor) => [money(cents(valor)), "Ganancia"]}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                  boxShadow: "0 14px 34px -26px rgba(15,23,42,0.5)",
                }}
              />
              <Area
                type="monotone"
                dataKey="ganancia"
                stroke="#10b981"
                strokeWidth={2.5}
                fill="url(#colorGanancia)"
                activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                animationDuration={400}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <SectionHeading
            title="Detalle por venta"
            subtitle={`${ventasOrdenadas.length} ${ventasOrdenadas.length === 1 ? "venta" : "ventas"} en el período`}
          />
        </div>
        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((item) => (
              <div key={item} className="ui-skeleton h-14 rounded-xl" />
            ))}
          </div>
        ) : ventasOrdenadas.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No hay ventas en este período"
            description="Probá con otro rango de fechas."
          />
        ) : (
          <div className="ui-scroll max-h-[360px] divide-y divide-slate-50 overflow-y-auto pr-1">
            {ventasOrdenadas.map((venta) => (
              <div
                key={venta.venta_id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-200 hover:bg-brand-50/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="ui-avatar bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                    <ShoppingBag size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {venta.cliente_nombre}
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(venta.fecha).toLocaleDateString("es-ES", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums text-slate-900">
                    {money(cents(venta.total))}
                  </p>
                  <p className="flex items-center justify-end gap-0.5 text-xs font-semibold text-brand-700">
                    <ArrowUpRight size={12} />
                    {money(cents(venta.ganancia))} ganancia
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default ReportesPage;
