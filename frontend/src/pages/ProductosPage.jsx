import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  Boxes,
  AlertTriangle,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import * as productosApi from "../api/productos";
import Modal from "../components/Modal";
import Button from "../components/Button";
import Badge from "../components/Badge";
import StatCard from "../components/StatCard";
import {
  PageHeader,
  Card,
  SearchInput,
  Segmented,
  LoadingState,
  EmptyState,
  Field,
} from "../components/ui";

const formVacio = {
  nombre: "",
  descripcion: "",
  precio_costo: "",
  precio_venta: "",
  stock: "",
};

function ProductosPage() {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [aviso, setAviso] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(formVacio);
  const [errorForm, setErrorForm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const [eliminando, setEliminando] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroStock, setFiltroStock] = useState("todos");

  const cargarProductos = useCallback(async () => {
    setLoading(true);
    setErrorCarga("");
    try {
      setProductos(await productosApi.getProductos());
    } catch (error) {
      console.error("Error al cargar productos:", error);
      setErrorCarga("No se pudieron cargar los productos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(cargarProductos);
  }, [cargarProductos]);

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

  const abrirEditar = (producto) => {
    setEditando(producto);
    setForm({
      nombre: producto.nombre,
      descripcion: producto.descripcion || "",
      precio_costo: producto.precio_costo,
      precio_venta: producto.precio_venta,
      stock: producto.stock,
    });
    setErrorForm("");
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorForm("");
    setGuardando(true);
    try {
      const payload = {
        ...form,
        precio_costo: Number(form.precio_costo),
        precio_venta: Number(form.precio_venta),
        stock: Number(form.stock),
      };
      if (editando) {
        await productosApi.updateProducto(editando.id, payload);
        setAviso({ tipo: "exito", texto: "Producto actualizado." });
      } else {
        await productosApi.createProducto(payload);
        setAviso({ tipo: "exito", texto: "Producto creado correctamente." });
      }
      setModalOpen(false);
      await cargarProductos();
    } catch (error) {
      console.error("Error al guardar producto:", error);
      setErrorForm(error.response?.data?.error || "Error al guardar el producto.");
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!eliminando) return;
    setGuardando(true);
    try {
      await productosApi.deleteProducto(eliminando.id);
      setAviso({ tipo: "exito", texto: `"${eliminando.nombre}" fue eliminado.` });
      setEliminando(null);
      await cargarProductos();
    } catch (error) {
      console.error("Error al eliminar producto:", error);
      setAviso({
        tipo: "error",
        texto: error.response?.data?.error || "No se pudo eliminar el producto.",
      });
      setEliminando(null);
    } finally {
      setGuardando(false);
    }
  };

  const stats = useMemo(() => {
    const stockBajo = productos.filter((p) => p.stock > 0 && p.stock <= 10).length;
    const sinStock = productos.filter((p) => p.stock === 0).length;
    const valor = productos.reduce(
      (acc, p) => acc + Math.round(Number(p.precio_venta) * 100) * Number(p.stock),
      0,
    );
    return { total: productos.length, stockBajo, sinStock, valor };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return productos.filter((producto) => {
      const coincide =
        producto.nombre.toLowerCase().includes(texto) ||
        (producto.descripcion || "").toLowerCase().includes(texto);
      if (!coincide) return false;
      if (filtroStock === "disponible") return producto.stock > 10;
      if (filtroStock === "bajo") return producto.stock > 0 && producto.stock <= 10;
      if (filtroStock === "agotado") return producto.stock === 0;
      return true;
    });
  }, [productos, busqueda, filtroStock]);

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
        eyebrow="Inventario"
        title="Productos"
        subtitle="Controlá el stock, los costos y los precios de venta"
        icon={Package}
        actions={<Button onClick={abrirCrear}><Plus size={17} /> Nuevo producto</Button>}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Boxes} label="Total productos" value={stats.total} color="slate" />
        <StatCard icon={AlertTriangle} label="Stock bajo" value={stats.stockBajo} color="amber" />
        <StatCard icon={Package} label="Sin stock" value={stats.sinStock} color="red" />
        <StatCard
          icon={DollarSign}
          label="Valor del inventario"
          value={`$${(stats.valor / 100).toFixed(2)}`}
          color="emerald"
        />
      </div>

      <Card className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={busqueda}
          onChange={setBusqueda}
          placeholder="Buscar por nombre o descripción..."
          className="w-full lg:max-w-sm"
        />
        <Segmented
          value={filtroStock}
          onChange={setFiltroStock}
          options={[
            { value: "todos", label: `Todos (${productos.length})` },
            { value: "disponible", label: "Disponibles" },
            { value: "bajo", label: `Stock bajo (${stats.stockBajo})` },
            { value: "agotado", label: `Agotados (${stats.sinStock})` },
          ]}
          className="ui-scroll overflow-x-auto"
        />
      </Card>

      <Card padded={false} className="overflow-hidden">
        {loading ? (
          <LoadingState label="Cargando productos..." />
        ) : errorCarga ? (
          <EmptyState
            icon={AlertCircle}
            title={errorCarga}
            action={<Button variant="secondary" onClick={cargarProductos}>Reintentar</Button>}
          />
        ) : productosFiltrados.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No se encontraron productos"
            description={
              busqueda || filtroStock !== "todos"
                ? "Probá con otra búsqueda o cambiá el filtro de stock."
                : "Todavía no cargaste productos a tu inventario."
            }
            action={
              !busqueda && filtroStock === "todos" ? (
                <Button onClick={abrirCrear}><Plus size={15} /> Crear el primero</Button>
              ) : null
            }
          />
        ) : (
          <div className="ui-scroll max-h-[calc(100vh-360px)] overflow-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur">
                <tr>
                  <th className="ui-th">Producto</th>
                  <th className="ui-th text-right">Costo</th>
                  <th className="ui-th text-right">Venta</th>
                  <th className="ui-th">Stock</th>
                  <th className="ui-th text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.map((producto) => {
                  const stock = Number(producto.stock);
                  const tono = stock > 10 ? "emerald" : stock > 0 ? "amber" : "red";
                  return (
                    <tr key={producto.id} className="ui-row group">
                      <td className="ui-td">
                        <div className="flex items-center gap-3">
                          <span className="ui-avatar bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                            {producto.nombre.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800">{producto.nombre}</p>
                            {producto.descripcion && (
                              <p className="max-w-[280px] truncate text-xs text-slate-400">
                                {producto.descripcion}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="ui-td text-right tabular-nums text-slate-500">
                        ${Number(producto.precio_costo).toFixed(2)}
                      </td>
                      <td className="ui-td text-right font-semibold tabular-nums text-slate-900">
                        ${Number(producto.precio_venta).toFixed(2)}
                      </td>
                      <td className="ui-td">
                        <Badge color={tono} dot>{stock} unids.</Badge>
                      </td>
                      <td className="ui-td">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEditar(producto)}
                            className="ui-icon-btn"
                            title="Editar producto"
                            aria-label={`Editar ${producto.nombre}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEliminando(producto)}
                            className="ui-icon-btn hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            title="Eliminar producto"
                            aria-label={`Eliminar ${producto.nombre}`}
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

      {/* Crear / editar */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !guardando && setModalOpen(false)}
        title={editando ? "Editar producto" : "Nuevo producto"}
        subtitle={editando ? `Actualizando "${editando.nombre}"` : "Completá los datos del producto"}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" form="form-producto" loading={guardando}>
              {editando ? "Guardar cambios" : "Crear producto"}
            </Button>
          </div>
        }
      >
        <form id="form-producto" onSubmit={handleSubmit} className="space-y-4">
          {errorForm && (
            <p className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle size={14} /> {errorForm}
            </p>
          )}
          <Field label="Nombre del producto">
            <input
              type="text"
              required
              value={form.nombre}
              onChange={(event) => setForm({ ...form, nombre: event.target.value })}
              placeholder="Ej. Chocolate Snickers"
              className="ui-input"
            />
          </Field>
          <Field label="Descripción (opcional)">
            <input
              type="text"
              value={form.descripcion}
              onChange={(event) => setForm({ ...form, descripcion: event.target.value })}
              placeholder="Ej. Barra de chocolate con maní 50 g"
              className="ui-input"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Precio costo ($)">
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.precio_costo}
                onChange={(event) => setForm({ ...form, precio_costo: event.target.value })}
                className="ui-input tabular-nums"
              />
            </Field>
            <Field label="Precio venta ($)">
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.precio_venta}
                onChange={(event) => setForm({ ...form, precio_venta: event.target.value })}
                className="ui-input tabular-nums"
              />
            </Field>
          </div>
          <Field label="Cantidad en stock">
            <input
              type="number"
              min="0"
              required
              value={form.stock}
              onChange={(event) => setForm({ ...form, stock: event.target.value })}
              className="ui-input tabular-nums"
            />
          </Field>
        </form>
      </Modal>

      {/* Confirmación */}
      <Modal
        isOpen={Boolean(eliminando)}
        onClose={() => !guardando && setEliminando(null)}
        title="Eliminar producto"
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
          Esta acción no se puede deshacer. Si el producto tiene ventas asociadas, el sistema
          no permitirá borrarlo para conservar el historial.
        </p>
      </Modal>
    </div>
  );
}

export default ProductosPage;
