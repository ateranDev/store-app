import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  UserCheck,
  Wallet,
  Phone,
  MapPin,
  History,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import * as clientesApi from "../api/clientes";
import Modal from "../components/Modal";
import Button from "../components/Button";
import StatCard from "../components/StatCard";
import Badge from "../components/Badge";
import HistorialClienteModal from "../components/HistorialClienteModal";
import {
  PageHeader,
  Card,
  SearchInput,
  Segmented,
  LoadingState,
  EmptyState,
  Field,
  Avatar,
} from "../components/ui";

const formVacio = { nombre: "", telefono: "", direccion: "" };
const money = (centavos) => `$${(centavos / 100).toFixed(2)}`;

function ClientesPage() {
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [aviso, setAviso] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(formVacio);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(null);
  const [historial, setHistorial] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroDeuda, setFiltroDeuda] = useState("todos");

  const cargarClientes = useCallback(async () => {
    setLoading(true);
    setErrorCarga("");
    try {
      // El backend devuelve deuda_total en la misma consulta (sin N+1).
      const data = await clientesApi.getClientes();
      setClientes(
        data.map((cliente) => ({
          ...cliente,
          // NUMERIC de PostgreSQL llega como string: normalizamos a centavos.
          deudaCentavos: Math.round(Number(cliente.deuda_total) * 100),
        })),
      );
    } catch (error) {
      console.error("Error al cargar clientes:", error);
      setErrorCarga("No se pudieron cargar los clientes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(cargarClientes);
  }, [cargarClientes]);

  useEffect(() => {
    if (!aviso || aviso.tipo !== "exito") return undefined;
    const timer = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(timer);
  }, [aviso]);

  const abrirCrear = () => {
    setEditando(null);
    setForm(formVacio);
    setErrorForm("");
    setModalOpen(true);
  };

  const abrirEditar = (cliente) => {
    setEditando(cliente);
    setForm({
      nombre: cliente.nombre,
      telefono: cliente.telefono || "",
      direccion: cliente.direccion || "",
    });
    setErrorForm("");
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      if (editando) {
        await clientesApi.updateCliente(editando.id, form);
        setAviso({ tipo: "exito", texto: "Cliente actualizado." });
      } else {
        await clientesApi.createCliente(form);
        setAviso({ tipo: "exito", texto: "Cliente creado correctamente." });
      }
      setModalOpen(false);
      await cargarClientes();
    } catch (error) {
      console.error("Error al guardar cliente:", error);
      setErrorForm(error.response?.data?.error || "Error al guardar el cliente.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!eliminando) return;
    setGuardando(true);
    try {
      await clientesApi.deleteCliente(eliminando.id);
      setAviso({ tipo: "exito", texto: `"${eliminando.nombre}" fue eliminado.` });
      setEliminando(null);
      await cargarClientes();
    } catch (error) {
      console.error("Error al eliminar cliente:", error);
      setAviso({
        tipo: "error",
        texto: error.response?.data?.error || "No se pudo eliminar el cliente.",
      });
      setEliminando(null);
    } finally {
      setGuardando(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: clientes.length,
      conDeuda: clientes.filter((c) => c.deudaCentavos > 0).length,
      deuda: clientes.reduce((acc, c) => acc + c.deudaCentavos, 0),
    }),
    [clientes],
  );

  const clientesFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return clientes.filter((cliente) => {
      const coincide =
        cliente.nombre.toLowerCase().includes(texto) ||
        (cliente.telefono || "").toLowerCase().includes(texto) ||
        (cliente.direccion || "").toLowerCase().includes(texto);
      if (!coincide) return false;
      if (filtroDeuda === "con-deuda") return cliente.deudaCentavos > 0;
      if (filtroDeuda === "al-dia") return cliente.deudaCentavos <= 0;
      return true;
    });
  }, [clientes, busqueda, filtroDeuda]);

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
        eyebrow="Cartera"
        title="Clientes"
        subtitle="Administrá tus clientes y consultá su historial crediticio"
        icon={Users}
        actions={<Button onClick={abrirCrear}><Plus size={17} /> Nuevo cliente</Button>}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon={Users} label="Total clientes" value={stats.total} color="slate" />
        <StatCard
          icon={UserCheck}
          label="Con deuda activa"
          value={stats.conDeuda}
          color="amber"
        />
        <StatCard
          icon={Wallet}
          label="Por cobrar"
          value={money(stats.deuda)}
          color="red"
        />
      </div>

      <Card className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={busqueda}
          onChange={setBusqueda}
          placeholder="Buscar por nombre, teléfono o dirección..."
          className="w-full lg:max-w-sm"
        />
        <Segmented
          value={filtroDeuda}
          onChange={setFiltroDeuda}
          options={[
            { value: "todos", label: `Todos (${clientes.length})` },
            { value: "con-deuda", label: `Con deuda (${stats.conDeuda})` },
            { value: "al-dia", label: "Al día" },
          ]}
        />
      </Card>

      <Card padded={false} className="overflow-hidden">
        {loading ? (
          <LoadingState label="Cargando clientes..." />
        ) : errorCarga ? (
          <EmptyState
            icon={AlertCircle}
            title={errorCarga}
            action={<Button variant="secondary" onClick={cargarClientes}>Reintentar</Button>}
          />
        ) : clientesFiltrados.length === 0 ? (
          <EmptyState
            icon={Users}
            title={busqueda || filtroDeuda !== "todos" ? "Sin resultados" : "No hay clientes todavía"}
            description={
              busqueda || filtroDeuda !== "todos"
                ? "Probá con otra búsqueda o cambiá el filtro."
                : "Creá el primer cliente para empezar a registrar ventas."
            }
            action={
              !busqueda && filtroDeuda === "todos" ? (
                <Button onClick={abrirCrear}><Plus size={15} /> Crear el primero</Button>
              ) : null
            }
          />
        ) : (
          <div className="ui-scroll max-h-[calc(100vh-360px)] overflow-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
                <tr>
                  <th className="ui-th">Cliente</th>
                  <th className="ui-th">Teléfono</th>
                  <th className="ui-th">Dirección</th>
                  <th className="ui-th">Estado</th>
                  <th className="ui-th text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientesFiltrados.map((cliente) => {
                  const conDeuda = cliente.deudaCentavos > 0;
                  return (
                    <tr key={cliente.id} className="ui-row group">
                      <td className="ui-td">
                        <div className="flex items-center gap-3">
                          <Avatar nombre={cliente.nombre} tone="sky" />
                          <p className="font-semibold text-slate-800">{cliente.nombre}</p>
                        </div>
                      </td>
                      <td className="ui-td text-slate-500">
                        {cliente.telefono ? (
                          <span className="flex items-center gap-1.5">
                            <Phone size={13} className="text-slate-300" />
                            {cliente.telefono}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="ui-td text-slate-500">
                        {cliente.direccion ? (
                          <span className="flex max-w-[220px] items-center gap-1.5">
                            <MapPin size={13} className="shrink-0 text-slate-300" />
                            <span className="truncate">{cliente.direccion}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="ui-td">
                        <Badge color={conDeuda ? "red" : "emerald"} dot>
                          {conDeuda ? `Debe ${money(cliente.deudaCentavos)}` : "Al día"}
                        </Badge>
                      </td>
                      <td className="ui-td">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setHistorial({ id: cliente.id, nombre: cliente.nombre })
                            }
                            className="ui-icon-btn"
                            title="Ver historial de deudas, abonos y compras"
                            aria-label={`Ver historial de ${cliente.nombre}`}
                          >
                            <History size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEditar(cliente)}
                            className="ui-icon-btn"
                            title="Editar cliente"
                            aria-label={`Editar ${cliente.nombre}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEliminando(cliente)}
                            className="ui-icon-btn hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            title="Eliminar cliente"
                            aria-label={`Eliminar ${cliente.nombre}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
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

      {/* Crear / editar */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !guardando && setModalOpen(false)}
        title={editando ? "Editar cliente" : "Nuevo cliente"}
        subtitle={editando ? `Actualizando "${editando.nombre}"` : "Completá los datos del cliente"}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" form="form-cliente" loading={guardando}>
              {editando ? "Guardar cambios" : "Crear cliente"}
            </Button>
          </div>
        }
      >
        <form id="form-cliente" onSubmit={handleSubmit} className="space-y-4">
          {errorForm && (
            <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle size={14} /> {errorForm}
            </p>
          )}
          <Field label="Nombre">
            <input
              type="text"
              required
              value={form.nombre}
              onChange={(event) => setForm({ ...form, nombre: event.target.value })}
              placeholder="Ej. María González"
              className="ui-input"
            />
          </Field>
          <Field label="Teléfono (opcional)">
            <input
              type="tel"
              value={form.telefono}
              onChange={(event) => setForm({ ...form, telefono: event.target.value })}
              placeholder="Ej. 600123456"
              className="ui-input"
            />
          </Field>
          <Field label="Dirección (opcional)">
            <input
              type="text"
              value={form.direccion}
              onChange={(event) => setForm({ ...form, direccion: event.target.value })}
              placeholder="Ej. Av. Central 123"
              className="ui-input"
            />
          </Field>
        </form>
      </Modal>

      {/* Confirmación de eliminación */}
      <Modal
        isOpen={Boolean(eliminando)}
        onClose={() => !guardando && setEliminando(null)}
        title="Eliminar cliente"
        subtitle={eliminando?.nombre}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEliminando(null)} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="button" variant="danger" onClick={confirmarEliminacion} loading={guardando}>
              Sí, eliminar
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600">
          Esta acción no se puede deshacer. Si el cliente tiene ventas, deudas o abonos
          asociados, el sistema no permitirá borrarlo para conservar el historial.
        </p>
      </Modal>
    </div>
  );
}

export default ClientesPage;
