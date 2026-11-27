import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Wallet,
  AlertCircle,
  History,
  CheckCircle2,
  UserCheck,
  CreditCard,
  RefreshCw,
  X,
  CalendarClock,
  ReceiptText,
} from "lucide-react";
import * as deudasApi from "../api/deudas";
import Modal from "../components/Modal";
import Button from "../components/Button";
import StatCard from "../components/StatCard";
import Badge from "../components/Badge";
import HistorialClienteModal from "../components/HistorialClienteModal";
import {
  PageHeader,
  Card,
  SearchInput,
  LoadingState,
  EmptyState,
  Field,
  Avatar,
  InfoRow,
} from "../components/ui";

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

function FiadosPage() {
  const [deudas, setDeudas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [aviso, setAviso] = useState(null); // { tipo: 'exito' | 'error', texto }
  const [historial, setHistorial] = useState(null);

  // Modal de abono agrupado por cliente.
  const [modalOpen, setModalOpen] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [montoAbono, setMontoAbono] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorAbono, setErrorAbono] = useState("");

  const cargarDeudas = useCallback(async () => {
    setLoading(true);
    setErrorCarga("");
    try {
      const data = await deudasApi.getDeudasPendientes();
      setDeudas(data);
    } catch (error) {
      console.error("Error al cargar deudas:", error);
      setErrorCarga("No se pudieron cargar las cuentas. Intentá nuevamente.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(cargarDeudas);
  }, [cargarDeudas]);

  // El aviso de éxito se oculta solo, sin dejar timers pendientes.
  useEffect(() => {
    if (!aviso || aviso.tipo !== "exito") return undefined;
    const timer = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(timer);
  }, [aviso]);

  // Todo se maneja en enteros (centavos) para evitar residuos como
  // 20.20 - 20.199999999999996 = 3.55e-15 que dejaban deudas "fantasma".
  const listaClientes = useMemo(() => {
    const map = new Map();
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    for (const deuda of deudas) {
      const saldoCentavos = cents(deuda.monto_pendiente);

      // Doble filtro: aunque el backend ya excluye saldos 0, acá tampoco se muestran.
      if (!Number.isFinite(saldoCentavos) || saldoCentavos <= 0) continue;

      if (!map.has(deuda.cliente_id)) {
        map.set(deuda.cliente_id, {
          cliente_id: deuda.cliente_id,
          cliente_nombre: deuda.cliente_nombre,
          saldoCentavos: 0,
          montoOriginalCentavos: 0,
          tiene_vencidas: false,
          deudas: [],
        });
      }

      const grupo = map.get(deuda.cliente_id);
      grupo.saldoCentavos += saldoCentavos;
      grupo.montoOriginalCentavos += cents(deuda.monto_original);

      if (deuda.fecha_vencimiento && new Date(deuda.fecha_vencimiento) < hoy) {
        grupo.tiene_vencidas = true;
      }

      grupo.deudas.push(deuda);
    }

    return [...map.values()].sort((a, b) => b.saldoCentavos - a.saldoCentavos);
  }, [deudas]);

  const listaClientesFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return listaClientes;
    return listaClientes.filter((cliente) =>
      cliente.cliente_nombre.toLowerCase().includes(texto),
    );
  }, [listaClientes, busqueda]);

  const abrirAbonoCliente = (grupo) => {
    setClienteSeleccionado(grupo);
    setMontoAbono("");
    setErrorAbono("");
    setModalOpen(true);
  };

  const montoCentavos = cents(montoAbono);
  const montoValido =
    montoCentavos > 0 &&
    (!clienteSeleccionado || montoCentavos <= clienteSeleccionado.saldoCentavos);

  const handleAbonarGlobal = async (event) => {
    event.preventDefault();

    if (!montoValido || !clienteSeleccionado) {
      setErrorAbono(
        montoCentavos <= 0
          ? "Ingresá un monto mayor a 0."
          : "El abono no puede ser mayor al saldo pendiente del cliente.",
      );
      return;
    }

    try {
      setGuardando(true);
      setErrorAbono("");

      // Un único llamado: el backend distribuye FIFO y hace rollback completo
      // si algo falla. Antes se hacía un POST por deuda (riesgo de pagos a medias).
      const resultado = await deudasApi.crearAbonoGlobalCliente(
        clienteSeleccionado.cliente_id,
        montoCentavos / 100,
      );

      if (resultado.cuenta_saldada) {
        // Sale de la tabla al instante, sin esperar el refetch.
        setDeudas((prev) =>
          prev.filter((d) => d.cliente_id !== clienteSeleccionado.cliente_id),
        );
        setAviso({
          tipo: "exito",
          texto: `¡Cuenta saldada! ${clienteSeleccionado.cliente_nombre} ya no aparece en Fiados.`,
        });
      } else {
        setDeudas((prev) =>
          prev.map((deuda) => {
            const actualizada = resultado.deudas.find((item) => item.id === deuda.id);
            // Si una deuda se saldó, se elimina de la vista aunque el backend
            // ya no la devuelva en el próximo refetch.
            if (actualizada && cents(actualizada.monto_pendiente) <= 0) return null;
            return actualizada ? { ...deuda, ...actualizada } : deuda;
          }).filter(Boolean),
        );
        setAviso({
          tipo: "exito",
          texto: `Abono registrado. Quedan ${money(cents(resultado.saldo_pendiente_cliente))} pendientes.`,
        });
      }

      setModalOpen(false);
      setClienteSeleccionado(null);
      setMontoAbono("");
      await cargarDeudas();
    } catch (error) {
      console.error("Error al registrar abono global:", error);
      const mensaje =
        error.response?.data?.error || "Error al registrar el abono. Intentá nuevamente.";
      setErrorAbono(mensaje);
      setAviso({ tipo: "error", texto: mensaje });
    } finally {
      setGuardando(false);
    }
  };

  const marcarAbonoTotalCliente = () => {
    if (clienteSeleccionado) {
      // toFixed evita volver a introducir 30.299999999999997.
      setMontoAbono((clienteSeleccionado.saldoCentavos / 100).toFixed(2));
      setErrorAbono("");
    }
  };

  const stats = useMemo(
    () => ({
      total: listaClientes.reduce((acc, c) => acc + c.saldoCentavos, 0),
      clientes: listaClientes.length,
      vencidos: listaClientes.filter((c) => c.tiene_vencidas).length,
    }),
    [listaClientes],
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
        eyebrow="Cobranza"
        title="Fiados"
        subtitle="Cuentas corrientes por cliente y pagos acumulados"
        icon={Wallet}
        actions={
          <Button variant="secondary" onClick={cargarDeudas} loading={loading}>
            <RefreshCw size={15} /> Actualizar
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon={Wallet} label="Total por cobrar" value={money(stats.total)} color="red" />
        <StatCard
          icon={UserCheck}
          label="Clientes con deuda"
          value={stats.clientes}
          color="amber"
        />
        <StatCard
          icon={CalendarClock}
          label="Con cuentas vencidas"
          value={stats.vencidos}
          color="sky"
        />
      </div>

      <Card>
        <SearchInput
          value={busqueda}
          onChange={setBusqueda}
          placeholder="Buscar cliente por nombre..."
          className="w-full sm:max-w-xs"
        />
      </Card>

      <Card padded={false} className="overflow-hidden">
        {loading ? (
          <LoadingState label="Cargando cuentas de clientes..." />
        ) : errorCarga ? (
          <EmptyState
            icon={AlertCircle}
            title={errorCarga}
            action={<Button variant="secondary" onClick={cargarDeudas}>Reintentar</Button>}
          />
        ) : listaClientes.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Todo al día"
            description="No hay deudas pendientes por cobrar."
          />
        ) : listaClientesFiltrados.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Sin resultados"
            description={`No hay clientes que coincidan con "${busqueda}".`}
          />
        ) : (
          <div className="ui-scroll max-h-[calc(100vh-360px)] overflow-auto">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
                <tr>
                  <th className="ui-th">Cliente</th>
                  <th className="ui-th">Compras pendientes</th>
                  <th className="ui-th">Estado</th>
                  <th className="ui-th text-right">Saldo pendiente</th>
                  <th className="ui-th text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {listaClientesFiltrados.map((cliente) => {
                  const progreso =
                    cliente.montoOriginalCentavos > 0
                      ? Math.min(
                          100,
                          Math.round(
                            ((cliente.montoOriginalCentavos - cliente.saldoCentavos) /
                              cliente.montoOriginalCentavos) *
                              100,
                          ),
                        )
                      : 0;
                  return (
                    <tr key={cliente.cliente_id} className="ui-row group">
                      <td className="ui-td">
                        <div className="flex items-center gap-3">
                          <Avatar nombre={cliente.cliente_nombre} tone="amber" />
                          <button
                            type="button"
                            onClick={() =>
                              setHistorial({
                                id: cliente.cliente_id,
                                nombre: cliente.cliente_nombre,
                              })
                            }
                            className="text-left font-semibold text-slate-800 transition-colors duration-200 hover:text-brand-700"
                            title="Ver historial completo de deudas y abonos"
                          >
                            {cliente.cliente_nombre}
                          </button>
                        </div>
                      </td>
                      <td className="ui-td">
                        <div className="w-36">
                          <Badge color="slate">
                            <ReceiptText size={12} />
                            {cliente.deudas.length}{" "}
                            {cliente.deudas.length === 1 ? "compra" : "compras"}
                          </Badge>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
                              style={{ width: `${progreso}%` }}
                            />
                          </div>
                          <p className="mt-1 text-[10px] text-slate-400">{progreso}% abonado</p>
                        </div>
                      </td>
                      <td className="ui-td">
                        <Badge color={cliente.tiene_vencidas ? "red" : "emerald"} dot>
                          {cliente.tiene_vencidas ? "Con vencidas" : "Al día"}
                        </Badge>
                      </td>
                      <td className="ui-td text-right font-bold tabular-nums text-rose-600">
                        {money(cliente.saldoCentavos)}
                      </td>
                      <td className="ui-td text-right">
                        <Button size="sm" onClick={() => abrirAbonoCliente(cliente)}>
                          <CreditCard size={15} />
                          Cobrar
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <HistorialClienteModal
        clienteId={historial?.id}
        clienteNombre={historial?.nombre}
        open={Boolean(historial)}
        onClose={() => setHistorial(null)}
      />

      {/* Abono global para el cliente */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !guardando && setModalOpen(false)}
        size="lg"
        title={`Cobrar cuenta — ${clienteSeleccionado?.cliente_nombre || ""}`}
        subtitle="El pago se distribuye de la compra más antigua a la más reciente"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              {clienteSeleccionado ? `${clienteSeleccionado.deudas.length} compras pendientes` : ""}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalOpen(false)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="form-abono-global"
                loading={guardando}
                disabled={!montoValido}
              >
                Aplicar pago
              </Button>
            </div>
          </div>
        }
      >
        {clienteSeleccionado && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <InfoRow
                label="Deuda total acumulada"
                value={money(clienteSeleccionado.saldoCentavos)}
                strong
              />
              <InfoRow
                label="Compras pendientes"
                value={clienteSeleccionado.deudas.length}
              />
            </div>

            <form id="form-abono-global" onSubmit={handleAbonarGlobal} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Field label="Monto entregado por el cliente ($)" className="flex-1" />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={marcarAbonoTotalCliente}
                >
                  <CheckCircle2 size={14} /> Saldar cuenta completa
                </Button>
              </div>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={clienteSeleccionado.monto_pendiente_total}
                placeholder="0.00"
                value={montoAbono}
                onChange={(event) => {
                  setMontoAbono(event.target.value);
                  setErrorAbono("");
                }}
                autoFocus
                aria-invalid={Boolean(errorAbono)}
                className={`ui-input text-lg font-semibold tabular-nums ${
                  errorAbono ? "!border-rose-300 !ring-4 !ring-rose-500/10" : ""
                }`}
              />
              {errorAbono ? (
                <p className="flex items-center gap-1.5 text-xs text-rose-600">
                  <AlertCircle size={13} /> {errorAbono}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                  <History size={13} />
                  Si se salda por completo, el cliente sale de Fiados automáticamente.
                </p>
              )}
            </form>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <ReceiptText size={13} />
                Desglose de compras pendientes
              </p>
              <div className="ui-scroll max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {clienteSeleccionado.deudas.map((deuda) => (
                  <div
                    key={deuda.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs"
                  >
                    <span className="text-slate-500">{fechaCorta(deuda.fecha_venta)}</span>
                    <span className="text-slate-600">
                      Pendiente:{" "}
                      <b className="tabular-nums text-rose-600">
                        {money(cents(deuda.monto_pendiente))}
                      </b>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default FiadosPage;
