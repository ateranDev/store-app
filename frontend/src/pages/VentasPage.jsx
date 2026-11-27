import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  Plus,
  Trash2,
  ShoppingCart,
  TrendingUp,
  Receipt,
  Minus,
  PackageSearch,
  Search,
  X,
  Eye,
  History,
  Wallet,
  CalendarDays,
  FilterX,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import * as ventasApi from "../api/ventas";
import * as productosApi from "../api/productos";
import * as clientesApi from "../api/clientes";
import Modal from "../components/Modal";
import Button from "../components/Button";
import Badge from "../components/Badge";
import StatCard from "../components/StatCard";
import DetalleVentaModal from "../components/DetalleVentaModal";
import HistorialClienteModal from "../components/HistorialClienteModal";
import {
  PageHeader,
  Card,
  SectionHeading,
  LoadingState,
  EmptyState,
  Segmented,
  Field,
  Avatar,
} from "../components/ui";

const cents = (valor) => Math.round(Number(valor || 0) * 100);
const money = (centavos) => `$${(centavos / 100).toFixed(2)}`;

// `toISOString()` usa UTC y puede cambiar el día según la zona horaria.
const fechaLocalISO = (fecha) =>
  `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;

const fechaTabla = (valor) =>
  new Date(valor).toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function VentasPage() {
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);

  const [loadingVentas, setLoadingVentas] = useState(true);
  const [loadingCatalogos, setLoadingCatalogos] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [aviso, setAviso] = useState(null);

  const [filtro, setFiltro] = useState({ fechaInicio: "", fechaFin: "", clienteId: "" });
  const [rango, setRango] = useState("todo");

  const [detalleVentaId, setDetalleVentaId] = useState(null);
  const [historialCliente, setHistorialCliente] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [clienteId, setClienteId] = useState("");
  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [mostrarListaClientes, setMostrarListaClientes] = useState(false);
  const [productoSeleccionado, setProductoSeleccionado] = useState("");
  const [cantidad, setCantidad] = useState(1);
  const [carrito, setCarrito] = useState([]);
  const [montoPagado, setMontoPagado] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorVenta, setErrorVenta] = useState("");

  const dropdownRef = useRef(null);

  const cargarCatalogos = useCallback(async () => {
    setLoadingCatalogos(true);
    try {
      const [productosData, clientesData] = await Promise.all([
        productosApi.getProductos(),
        clientesApi.getClientes(),
      ]);
      setProductos(productosData);
      setClientes(
        clientesData.map((cliente) => ({
          ...cliente,
          deuda_total: Number(cliente.deuda_total),
        })),
      );
    } catch (error) {
      console.error("Error al cargar catálogos:", error);
    } finally {
      setLoadingCatalogos(false);
    }
  }, []);

  // Los filtros viajan a la API: no descargamos todo el historial para
  // recortarlo en el navegador.
  const cargarVentas = useCallback(async (filtrosActuales) => {
    setLoadingVentas(true);
    setErrorCarga("");
    try {
      setVentas(await ventasApi.getVentas(filtrosActuales));
    } catch (error) {
      console.error("Error al cargar ventas:", error);
      setErrorCarga("No se pudieron cargar las ventas. Reintentá.");
    } finally {
      setLoadingVentas(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(cargarCatalogos);
  }, [cargarCatalogos]);

  useEffect(() => {
    queueMicrotask(() => cargarVentas(filtro));
  }, [filtro, cargarVentas]);

  useEffect(() => {
    if (!aviso || aviso.tipo !== "exito") return undefined;
    const timer = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(timer);
  }, [aviso]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMostrarListaClientes(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const aplicarRango = (dias) => {
    setRango(dias);
    if (dias === "todo") {
      setFiltro((actual) => ({ ...actual, fechaInicio: "", fechaFin: "" }));
      return;
    }
    const fin = new Date();
    const inicio = new Date();
    inicio.setDate(fin.getDate() - Number(dias));
    setFiltro((actual) => ({
      ...actual,
      fechaInicio: fechaLocalISO(inicio),
      fechaFin: fechaLocalISO(fin),
    }));
  };

  const hayFiltros = Boolean(filtro.fechaInicio || filtro.fechaFin || filtro.clienteId);

  const limpiarFiltros = () => {
    setRango("todo");
    setFiltro({ fechaInicio: "", fechaFin: "", clienteId: "" });
  };

  const abrirModal = () => {
    setClienteId("");
    setBusquedaCliente("");
    setMostrarListaClientes(false);
    setProductoSeleccionado("");
    setCantidad(1);
    setCarrito([]);
    setMontoPagado("");
    setErrorVenta("");
    setModalOpen(true);
  };

  const clientesFiltrados = useMemo(() => {
    const texto = busquedaCliente.trim().toLowerCase();
    return clientes.filter((cliente) => cliente.nombre.toLowerCase().includes(texto));
  }, [clientes, busquedaCliente]);

  const seleccionarCliente = (cliente) => {
    setClienteId(cliente.id);
    setBusquedaCliente(cliente.nombre);
    setMostrarListaClientes(false);
    setErrorVenta("");
  };

  const agregarAlCarrito = () => {
    setErrorVenta("");
    const producto = productos.find((item) => item.id === Number(productoSeleccionado));
    if (!producto) return;

    const cantidadSolicitada = Number(cantidad);
    const yaEnCarrito = carrito.find((item) => item.producto_id === producto.id);
    const totalSolicitado = (yaEnCarrito?.cantidad || 0) + cantidadSolicitada;

    if (totalSolicitado > Number(producto.stock)) {
      setErrorVenta(`Stock insuficiente para "${producto.nombre}". Disponible: ${producto.stock}.`);
      return;
    }

    if (yaEnCarrito) {
      setCarrito(
        carrito.map((item) =>
          item.producto_id === producto.id
            ? { ...item, cantidad: totalSolicitado }
            : item,
        ),
      );
    } else {
      setCarrito([
        ...carrito,
        {
          producto_id: producto.id,
          nombre: producto.nombre,
          precioCentavos: cents(producto.precio_venta),
          cantidad: cantidadSolicitada,
        },
      ]);
    }
    setProductoSeleccionado("");
    setCantidad(1);
  };

  const ajustarCantidad = (producto_id, delta) => {
    setCarrito(
      carrito
        .map((item) =>
          item.producto_id === producto_id
            ? { ...item, cantidad: item.cantidad + delta }
            : item,
        )
        .filter((item) => item.cantidad > 0),
    );
  };

  const totalCentavos = carrito.reduce(
    (acc, item) => acc + item.precioCentavos * item.cantidad,
    0,
  );
  const pagadoCentavos = Math.max(0, cents(montoPagado));
  const fiadoCentavos = Math.max(totalCentavos - pagadoCentavos, 0);

  const marcarPagoCompleto = () => setMontoPagado((totalCentavos / 100).toFixed(2));
  const marcarSinPago = () => setMontoPagado("0");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorVenta("");

    if (!clienteId) {
      setErrorVenta("Seleccioná un cliente válido de la lista.");
      return;
    }
    if (carrito.length === 0) {
      setErrorVenta("Agregá al menos un producto a la venta.");
      return;
    }
    if (pagadoCentavos > totalCentavos) {
      setErrorVenta("El monto pagado no puede ser mayor al total.");
      return;
    }

    try {
      setGuardando(true);

      let fecha_vencimiento = null;
      if (fiadoCentavos > 0) {
        // Sumar un mes sin desbordar: 31/01 -> 28/02, no 03/03.
        const fecha = new Date();
        const dia = fecha.getDate();
        fecha.setDate(1);
        fecha.setMonth(fecha.getMonth() + 1);
        const ultimoDia = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
        fecha.setDate(Math.min(dia, ultimoDia));
        fecha_vencimiento = fechaLocalISO(fecha);
      }

      await ventasApi.createVenta({
        cliente_id: Number(clienteId),
        productos: carrito.map((item) => ({
          producto_id: item.producto_id,
          cantidad: item.cantidad,
        })),
        monto_pagado: pagadoCentavos / 100,
        fecha_vencimiento,
      });

      setModalOpen(false);
      setAviso({ tipo: "exito", texto: "Venta registrada correctamente." });
      await Promise.all([cargarVentas(filtro), cargarCatalogos()]);
    } catch (error) {
      console.error("Error al crear venta:", error);
      setErrorVenta(error.response?.data?.error || "Error al registrar la venta.");
    } finally {
      setGuardando(false);
    }
  };

  const stats = useMemo(
    () => ({
      cantidad: ventas.length,
      total: ventas.reduce((acc, venta) => acc + cents(venta.total), 0),
      pagado: ventas.reduce((acc, venta) => acc + cents(venta.monto_pagado), 0),
      fiado: ventas.reduce((acc, venta) => acc + cents(venta.monto_fiado), 0),
    }),
    [ventas],
  );

  const clienteSeleccionado = clientes.find((item) => item.id === Number(clienteId));

  return (
    <div className="space-y-5 pb-8">
      {aviso && (
        <div
          role="status"
          className="animate-fade flex items-center gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800"
        >
          <CheckCircle2 size={17} className="shrink-0" />
          <span className="flex-1">{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
            <X size={15} />
          </button>
        </div>
      )}

      <PageHeader
        eyebrow="Operación diaria"
        title="Ventas"
        subtitle="Registrá ventas y consultá el historial completo de tus clientes"
        icon={ShoppingCart}
        actions={
          <Button onClick={abrirModal}>
            <Plus size={17} />
            Nueva venta
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Receipt} label="Ventas en el período" value={stats.cantidad} color="slate" />
        <StatCard icon={TrendingUp} label="Total vendido" value={money(stats.total)} color="sky" />
        <StatCard icon={CheckCircle2} label="Cobrado" value={money(stats.pagado)} color="emerald" />
        <StatCard icon={Wallet} label="Fiado del período" value={money(stats.fiado)} color="amber" />
      </div>

      {/* Filtros */}
      <Card className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Segmented
            value={rango}
            onChange={aplicarRango}
            options={[
              { value: "7", label: "7 días" },
              { value: "30", label: "30 días" },
              { value: "90", label: "90 días" },
              { value: "todo", label: "Todo" },
            ]}
          />
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
            <CalendarDays size={15} className="shrink-0 text-brand-500" />
            <input
              type="date"
              value={filtro.fechaInicio}
              onChange={(event) => {
                setRango("custom");
                setFiltro((actual) => ({ ...actual, fechaInicio: event.target.value }));
              }}
              className="w-[118px] bg-transparent text-xs text-slate-700 outline-none"
              aria-label="Fecha desde"
            />
            <span className="text-slate-300">→</span>
            <input
              type="date"
              value={filtro.fechaFin}
              onChange={(event) => {
                setRango("custom");
                setFiltro((actual) => ({ ...actual, fechaFin: event.target.value }));
              }}
              className="w-[118px] bg-transparent text-xs text-slate-700 outline-none"
              aria-label="Fecha hasta"
            />
          </div>
          <select
            value={filtro.clienteId}
            onChange={(event) =>
              setFiltro((actual) => ({ ...actual, clienteId: event.target.value }))
            }
            className="ui-input w-full lg:w-52"
            aria-label="Filtrar por cliente"
          >
            <option value="">Todos los clientes</option>
            {clientes.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="whitespace-nowrap">
            <b className="text-slate-700">{ventas.length}</b> resultados
          </span>
          {hayFiltros && (
            <Button variant="ghost" size="sm" onClick={limpiarFiltros}>
              <FilterX size={14} /> Limpiar
            </Button>
          )}
        </div>
      </Card>

      {/* Historial de ventas */}
      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <SectionHeading
            title="Historial de ventas"
            subtitle="Hacé clic en la fecha para ver la cuenta del cliente, o en productos para ver el detalle"
          />
        </div>

        {loadingVentas || loadingCatalogos ? (
          <LoadingState label="Cargando ventas..." />
        ) : errorCarga ? (
          <EmptyState
            icon={AlertCircle}
            title={errorCarga}
            description="Revisá la conexión con la API e intentá de nuevo."
            action={<Button variant="secondary" onClick={() => cargarVentas(filtro)}>Reintentar</Button>}
          />
        ) : ventas.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No hay ventas en este período"
            description="Probá con otro rango de fechas o registrá la primera venta."
            action={hayFiltros ? <Button variant="secondary" onClick={limpiarFiltros}>Ver todas</Button> : <Button onClick={abrirModal}><Plus size={15} /> Nueva venta</Button>}
          />
        ) : (
          <div className="ui-scroll max-h-[calc(100vh-360px)] overflow-auto">
            <table className="w-full min-w-[900px] border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
                <tr>
                  <th className="ui-th">Cliente</th>
                  <th className="ui-th">Fecha</th>
                  <th className="ui-th">Productos</th>
                  <th className="ui-th text-right">Total</th>
                  <th className="ui-th text-right">Pagado</th>
                  <th className="ui-th text-right">Fiado</th>
                  <th className="ui-th text-center">Estado</th>
                </tr>
              </thead>
              <tbody>
                {ventas.map((venta) => {
                  const conFiado = cents(venta.monto_fiado) > 0;
                  return (
                    <tr key={venta.id} className="ui-row">
                      <td className="ui-td">
                        <div className="flex items-center gap-2.5">
                          <Avatar nombre={venta.cliente_nombre} tone="sky" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800">{venta.cliente_nombre}</p>
                            <button
                              type="button"
                              onClick={() =>
                                setHistorialCliente({ id: venta.cliente_id, nombre: venta.cliente_nombre })
                              }
                              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-brand-700 transition-colors duration-200 hover:text-brand-900"
                              title="Ver historial de deudas, abonos y compras"
                            >
                              <History size={11} /> Ver historial
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="ui-td whitespace-nowrap text-xs text-slate-500">
                        {fechaTabla(venta.fecha)}
                      </td>
                      <td className="ui-td">
                        <div className="flex max-w-[260px] items-center gap-2">
                          <span className="truncate text-xs text-slate-500">
                            {venta.productos_resumen || "—"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDetalleVentaId(venta.id)}
                            className="ui-icon-btn !h-7 !w-7 shrink-0"
                            title="Ver productos que se llevó"
                            aria-label={`Ver productos de la venta ${venta.id}`}
                          >
                            <Eye size={13} />
                          </button>
                          <Badge color="slate">{venta.cantidad_items || 0}</Badge>
                        </div>
                      </td>
                      <td className="ui-td text-right font-semibold tabular-nums text-slate-900">
                        {money(cents(venta.total))}
                      </td>
                      <td className="ui-td text-right tabular-nums text-brand-700">
                        {money(cents(venta.monto_pagado))}
                      </td>
                      <td className="ui-td text-right tabular-nums text-amber-700">
                        {money(cents(venta.monto_fiado))}
                      </td>
                      <td className="ui-td text-center">
                        <Badge color={conFiado ? "amber" : "emerald"} dot>
                          {conFiado ? "Con fiado" : "Pagada"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modales */}
      <DetalleVentaModal
        ventaId={detalleVentaId}
        open={Boolean(detalleVentaId)}
        onClose={() => setDetalleVentaId(null)}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !guardando && setModalOpen(false)}
        size="lg"
        title="Nueva venta"
        subtitle="Seleccioná el cliente, armá el carrito y definí el pago"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <span className="text-slate-400">Total </span>
              <span className="text-base font-bold tabular-nums text-slate-900">
                {money(totalCentavos)}
              </span>
              {fiadoCentavos > 0 && (
                <span className="ml-2 text-xs font-medium text-amber-600">
                  · {money(fiadoCentavos)} fiado
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} disabled={guardando}>
                Cancelar
              </Button>
              <Button type="submit" form="form-venta" loading={guardando}>
                Registrar venta
              </Button>
            </div>
          </div>
        }
      >
        <form id="form-venta" onSubmit={handleSubmit} className="space-y-5">
          {errorVenta && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {errorVenta}
            </div>
          )}

          {/* Cliente con buscador */}
          <div className="relative" ref={dropdownRef}>
            <Field label="Cliente">
              <div className="relative">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={busquedaCliente}
                  placeholder="Escribí para buscar un cliente..."
                  onChange={(event) => {
                    setBusquedaCliente(event.target.value);
                    setMostrarListaClientes(true);
                    if (!event.target.value) setClienteId("");
                  }}
                  onFocus={() => setMostrarListaClientes(true)}
                  className="ui-input pl-10 pr-9"
                  aria-invalid={Boolean(errorVenta && !clienteId)}
                />
                {busquedaCliente && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusquedaCliente("");
                      setClienteId("");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                    aria-label="Limpiar cliente"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </Field>

            {mostrarListaClientes && (
              <div className="ui-scroll absolute z-30 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl animate-fade">
                {clientesFiltrados.length === 0 ? (
                  <p className="px-3 py-3 text-center text-xs text-slate-400">No se encontraron clientes.</p>
                ) : (
                  clientesFiltrados.map((cliente) => (
                    <button
                      key={cliente.id}
                      type="button"
                      onClick={() => seleccionarCliente(cliente)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-200 hover:bg-brand-50 ${
                        Number(clienteId) === cliente.id ? "bg-brand-50 font-semibold text-brand-700" : "text-slate-700"
                      }`}
                    >
                      <span className="truncate">{cliente.nombre}</span>
                      {cliente.deuda_total > 0 && (
                        <Badge color="amber">Debe ${cliente.deuda_total.toFixed(2)}</Badge>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}

            {clienteSeleccionado && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <Avatar nombre={clienteSeleccionado.nombre} tone="sky" className="!h-6 !w-6 !text-[10px]" />
                  {clienteSeleccionado.deuda_total > 0 ? (
                    <span className="text-amber-700">
                      Deuda actual: <b>${clienteSeleccionado.deuda_total.toFixed(2)}</b>
                    </span>
                  ) : (
                    <span className="text-brand-700">Cliente al día</span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setHistorialCliente({ id: clienteSeleccionado.id, nombre: clienteSeleccionado.nombre })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-900"
                >
                  <History size={12} /> Ver historial crediticio
                </button>
              </div>
            )}
          </div>

          {/* Productos */}
          <div>
            <Field label="Agregar productos" hint="El stock se valida antes de agregar y en el servidor al guardar.">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <PackageSearch
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    value={productoSeleccionado}
                    onChange={(event) => setProductoSeleccionado(event.target.value)}
                    className="ui-input appearance-none pl-10"
                  >
                    <option value="">Seleccioná un producto</option>
                    {productos.map((producto) => (
                      <option key={producto.id} value={producto.id} disabled={Number(producto.stock) === 0}>
                        {producto.nombre} — ${Number(producto.precio_venta).toFixed(2)} ({producto.stock} disp.)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex shrink-0 items-center rounded-xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setCantidad((valor) => Math.max(1, Number(valor) - 1))}
                    className="px-2.5 py-2.5 text-slate-400 transition-colors duration-200 hover:text-slate-700"
                    aria-label="Disminuir cantidad"
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={cantidad}
                    onChange={(event) => setCantidad(event.target.value)}
                    className="w-9 bg-transparent text-center text-sm font-semibold outline-none"
                    aria-label="Cantidad"
                  />
                  <button
                    type="button"
                    onClick={() => setCantidad((valor) => Number(valor) + 1)}
                    className="px-2.5 py-2.5 text-slate-400 transition-colors duration-200 hover:text-slate-700"
                    aria-label="Aumentar cantidad"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <Button type="button" size="icon" onClick={agregarAlCarrito} title="Agregar al carrito">
                  <Plus size={17} />
                </Button>
              </div>
            </Field>

            {carrito.length > 0 && (
              <div className="ui-scroll mt-3 max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {carrito.map((item) => (
                  <div
                    key={item.producto_id}
                    className="animate-fade flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{item.nombre}</span>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => ajustarCantidad(item.producto_id, -1)}
                          className="flex h-5 w-5 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200"
                          aria-label={`Quitar una unidad de ${item.nombre}`}
                        >
                          <Minus size={11} />
                        </button>
                        <span className="w-5 text-center text-xs font-semibold tabular-nums text-slate-700">
                          {item.cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => ajustarCantidad(item.producto_id, 1)}
                          className="flex h-5 w-5 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200"
                          aria-label={`Agregar una unidad de ${item.nombre}`}
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                      <span className="w-16 text-right text-xs font-semibold tabular-nums text-slate-700">
                        {money(item.precioCentavos * item.cantidad)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCarrito((actual) => actual.filter((p) => p.producto_id !== item.producto_id))}
                        className="text-slate-300 transition-colors duration-200 hover:text-rose-500"
                        aria-label={`Eliminar ${item.nombre} del carrito`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pago */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Field label="Monto pagado" className="flex-1" />
              <div className="flex gap-1.5 pb-1.5">
                <button
                  type="button"
                  onClick={marcarSinPago}
                  className="ui-chip border border-slate-200 text-slate-500 transition-colors duration-200 hover:bg-slate-50"
                >
                  Sin pago
                </button>
                <button
                  type="button"
                  onClick={marcarPagoCompleto}
                  className="ui-chip border border-brand-200 bg-brand-50 text-brand-700 transition-colors duration-200 hover:bg-brand-100"
                >
                  Pago completo
                </button>
              </div>
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              value={montoPagado}
              placeholder="0.00"
              onChange={(event) => {
                setMontoPagado(event.target.value);
                setErrorVenta("");
              }}
              className="ui-input font-semibold tabular-nums"
            />
            {fiadoCentavos > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-700">
                <span>Queda como fiado</span>
                <span className="font-bold tabular-nums">{money(fiadoCentavos)}</span>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Se renderiza después del formulario para quedar por encima si se abre desde él. */}
      <HistorialClienteModal
        clienteId={historialCliente?.id}
        clienteNombre={historialCliente?.nombre}
        open={Boolean(historialCliente)}
        onClose={() => setHistorialCliente(null)}
      />
    </div>
  );
}

export default VentasPage;
