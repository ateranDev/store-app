import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  ReceiptText,
  ShoppingBag,
  Eye,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";
import Badge from "./Badge";
import DetalleVentaModal from "./DetalleVentaModal";
import { LoadingState, Segmented } from "./ui";
import * as deudasApi from "../api/deudas";
import * as ventasApi from "../api/ventas";

const cents = (valor) => Math.round(Number(valor || 0) * 100);
const money = (centavos) => `$${(centavos / 100).toFixed(2)}`;

const fechaCorta = (valor) =>
  valor
    ? new Date(valor).toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

function HistorialClienteModal({ clienteId, clienteNombre, open, onClose }) {
  const [deudas, setDeudas] = useState([]);
  const [abonos, setAbonos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("deudas");
  const [detalleVentaId, setDetalleVentaId] = useState(null);

  useEffect(() => {
    if (!open || !clienteId) return undefined;
    let cancelado = false;

    const cargar = async () => {
      setLoading(true);
      setError("");
      setTab("deudas");
      try {
        // 3 consultas en paralelo: ningún N+1 por deuda ni por venta.
        const [deudasData, abonosData, ventasData] = await Promise.all([
          deudasApi.getDeudasCliente(clienteId),
          deudasApi.getAbonosCliente(clienteId),
          ventasApi.getVentas({ clienteId }),
        ]);
        if (!cancelado) {
          setDeudas(deudasData);
          setAbonos(abonosData);
          setVentas(ventasData);
        }
      } catch (err) {
        console.error("Error al cargar el historial del cliente:", err);
        if (!cancelado) setError("No se pudo cargar el historial de este cliente.");
      } finally {
        if (!cancelado) setLoading(false);
      }
    };

    queueMicrotask(cargar);
    return () => {
      cancelado = true;
    };
  }, [open, clienteId]);

  const resumen = useMemo(() => {
    const originalCentavos = deudas.reduce((acc, d) => acc + cents(d.monto_original), 0);
    const pendienteCentavos = deudas
      .filter((d) => d.estado === "pendiente" && cents(d.monto_pendiente) > 0)
      .reduce((acc, d) => acc + cents(d.monto_pendiente), 0);
    const abonadoCentavos = abonos.reduce((acc, a) => acc + cents(a.monto), 0);
    return {
      originalCentavos,
      pendienteCentavos,
      abonadoCentavos,
      saldadas: deudas.filter((d) => d.estado === "pagada").length,
      pendientes: deudas.filter(
        (d) => d.estado === "pendiente" && cents(d.monto_pendiente) > 0,
      ).length,
    };
  }, [deudas, abonos]);

  return (
    <>
      <Modal
        isOpen={open}
        onClose={onClose}
        size="xl"
        title={`Historial de ${clienteNombre || "cliente"}`}
        subtitle="Deudas, abonos y compras registradas"
        footer={
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        }
      >
        {loading ? (
          <LoadingState label="Reuniendo el historial..." />
        ) : error ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-rose-600">
            <AlertCircle size={22} />
            {error}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Resumen */}
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              {[
                {
                  label: "Deuda pendiente",
                  value: money(resumen.pendienteCentavos),
                  tone: resumen.pendienteCentavos > 0 ? "text-rose-600" : "text-brand-600",
                  icon: Wallet,
                },
                { label: "Total abonado", value: money(resumen.abonadoCentavos), tone: "text-brand-700", icon: CheckCircle2 },
                { label: "Cuentas saldadas", value: resumen.saldadas, tone: "text-slate-900", icon: ReceiptText },
                { label: "Compras registradas", value: ventas.length, tone: "text-slate-900", icon: ShoppingBag },
              ].map(({ label, value, tone, icon: Icon }) => (
                <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <Icon size={12} /> {label}
                  </div>
                  <p className={`mt-1.5 text-base font-bold tabular-nums ${tone}`}>{value}</p>
                </div>
              ))}
            </div>

            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: "deudas", label: `Deudas (${deudas.length})` },
                { value: "abonos", label: `Abonos (${abonos.length})` },
                { value: "ventas", label: `Ventas (${ventas.length})` },
              ]}
            />

            <div className="ui-scroll max-h-[46vh] space-y-2 overflow-y-auto pr-1">
              {tab === "deudas" &&
                (deudas.length ? (
                  deudas.map((deuda) => {
                    const original = cents(deuda.monto_original);
                    const abonado = cents(deuda.total_abonado);
                    const pendiente = cents(deuda.monto_pendiente);
                    const progreso = original > 0 ? Math.min(100, Math.round((abonado / original) * 100)) : 100;
                    const saldada = deuda.estado === "pagada" || pendiente <= 0;

                    return (
                      <div key={deuda.id} className="rounded-xl border border-slate-100 bg-white p-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              Cuenta #{deuda.id}
                              <span className="ml-2 text-xs font-normal text-slate-400">
                                Compra {fechaCorta(deuda.fecha_venta)}
                              </span>
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                              <CalendarDays size={12} />
                              Vence {fechaCorta(deuda.fecha_vencimiento)}
                            </p>
                          </div>
                          <Badge color={saldada ? "emerald" : "amber"} dot>
                            {saldada ? "Saldada" : `Pendiente ${money(pendiente)}`}
                          </Badge>
                        </div>
                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ${saldada ? "bg-brand-500" : "bg-amber-400"}`}
                            style={{ width: `${progreso}%` }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-500">
                          <span>Original: <b className="text-slate-700">{money(original)}</b></span>
                          <span>Abonado: <b className="text-brand-700">{money(abonado)}</b></span>
                          <span>Abonos: <b className="text-slate-700">{deuda.cantidad_abonos ?? 0}</b></span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">Este cliente no tiene deudas registradas.</p>
                ))}

              {tab === "abonos" &&
                (abonos.length ? (
                  abonos.map((abono) => (
                    <div
                      key={abono.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{money(cents(abono.monto))}</p>
                        <p className="text-[11px] text-slate-400">
                          Deuda #{abono.deuda_id} · Venta #{abono.venta_id} · {fechaCorta(abono.fecha)}
                        </p>
                      </div>
                      <Badge color={abono.deuda_estado === "pagada" ? "emerald" : "amber"}>
                        {abono.deuda_estado === "pagada" ? "Cuenta saldada" : "Abono parcial"}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">Todavía no se registraron abonos.</p>
                ))}

              {tab === "ventas" &&
                (ventas.length ? (
                  ventas.map((venta) => (
                    <div
                      key={venta.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {venta.productos_resumen || `Venta #${venta.id}`}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {fechaCorta(venta.fecha)} · {venta.cantidad_items || 0} productos
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold tabular-nums text-slate-900">
                          {money(cents(venta.total))}
                        </p>
                        <button
                          type="button"
                          onClick={() => setDetalleVentaId(venta.id)}
                          className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 transition-colors duration-200 hover:text-brand-900"
                        >
                          <Eye size={12} /> Ver productos
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">Este cliente no tiene compras registradas.</p>
                ))}
            </div>
          </div>
        )}
      </Modal>

      <DetalleVentaModal
        ventaId={detalleVentaId}
        open={Boolean(detalleVentaId)}
        onClose={() => setDetalleVentaId(null)}
      />
    </>
  );
}

export default HistorialClienteModal;
