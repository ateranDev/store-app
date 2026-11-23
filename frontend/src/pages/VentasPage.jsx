import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, ShoppingCart, Receipt, TrendingUp, Minus, Search, X, Check, PackagePlus } from 'lucide-react';
import * as ventasApi from '../api/ventas';
import * as productosApi from '../api/productos';
import * as clientesApi from '../api/clientes';
import Modal from '../components/Modal';
import Button from '../components/Button';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';

function VentasPage() {
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [clienteId, setClienteId] = useState('');
  const [clienteBusqueda, setClienteBusqueda] = useState('');
  const [productoBusqueda, setProductoBusqueda] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [montoPagado, setMontoPagado] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => { cargarDatos(); }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [ventasData, productosData, clientesData] = await Promise.all([
        ventasApi.getVentas(),
        productosApi.getProductos(),
        clientesApi.getClientes(),
      ]);
      setVentas(ventasData);
      setProductos(productosData);
      setClientes(clientesData.map((c) => ({ ...c, deuda_total: Number(c.deuda_total || 0) })));
    } catch (error) {
      console.error('Error al cargar datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = () => {
    setClienteId('');
    setClienteBusqueda('');
    setProductoBusqueda('');
    setCarrito([]);
    setMontoPagado('');
    setModalOpen(true);
  };

  const clientesFiltrados = useMemo(() => {
    const q = clienteBusqueda.trim().toLowerCase();
    if (!q) return clientes.slice(0, 8);
    return clientes.filter((c) =>
      c.nombre.toLowerCase().includes(q) || (c.telefono || '').toLowerCase().includes(q)
    ).slice(0, 8);
  }, [clientes, clienteBusqueda]);

  const productosFiltrados = useMemo(() => {
    const q = productoBusqueda.trim().toLowerCase();
    return productos
      .filter((p) => p.stock > 0)
      .filter((p) => !q || p.nombre.toLowerCase().includes(q) || (p.descripcion || '').toLowerCase().includes(q))
      .slice(0, 12);
  }, [productos, productoBusqueda]);

  const agregarAlCarrito = (producto) => {
    if (!producto || producto.stock <= 0) return;
    setCarrito((prev) => {
      const existente = prev.find((i) => i.producto_id === producto.id);
      if (existente) {
        if (existente.cantidad >= producto.stock) return prev;
        return prev.map((i) => i.producto_id === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i);
      }
      return [...prev, {
        producto_id: producto.id,
        nombre: producto.nombre,
        precio_venta: Number(producto.precio_venta),
        stock: producto.stock,
        cantidad: 1,
      }];
    });
  };

  const ajustarCantidad = (producto_id, delta) => {
    setCarrito((prev) => prev.map((item) => {
      if (item.producto_id !== producto_id) return item;
      const next = item.cantidad + delta;
      if (next < 1) return item;
      if (next > item.stock) return item;
      return { ...item, cantidad: next };
    }));
  };

  const quitarDelCarrito = (producto_id) => setCarrito((prev) => prev.filter((i) => i.producto_id !== producto_id));

  const total = carrito.reduce((acc, item) => acc + item.precio_venta * item.cantidad, 0);
  const pagado = Math.min(Number(montoPagado) || 0, total);
  const fiado = Math.max(total - pagado, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clienteId) return alert('Selecciona un cliente');
    if (carrito.length === 0) return alert('Agrega al menos un producto');
    if (pagado > total) return alert('El monto pagado no puede ser mayor al total');

    try {
      setGuardando(true);
      let fecha_vencimiento = null;
      if (fiado > 0) {
        const f = new Date();
        f.setMonth(f.getMonth() + 1);
        fecha_vencimiento = f.toISOString().split('T')[0];
      }
      await ventasApi.createVenta({
        cliente_id: Number(clienteId),
        productos: carrito.map((item) => ({ producto_id: item.producto_id, cantidad: item.cantidad })),
        monto_pagado: pagado,
        fecha_vencimiento,
      });
      setModalOpen(false);
      cargarDatos();
    } catch (error) {
      console.error('Error al crear venta:', error);
      alert(error.response?.data?.error || 'Error al registrar la venta');
    } finally {
      setGuardando(false);
    }
  };

  const totalVentas = ventas.length;
  const totalVendidoGeneral = ventas.reduce((acc, v) => acc + Number(v.total), 0);
  const totalFiadoGeneral = ventas.reduce((acc, v) => acc + Number(v.monto_fiado), 0);
  const clienteSeleccionado = clientes.find((c) => c.id === Number(clienteId));

  const inputCls = 'w-full bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all';

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Ventas</h1>
          <p className="text-sm text-slate-400 mt-1">Registra ventas de forma rápida</p>
        </div>
        <Button onClick={abrirModal}><Plus size={18} />Nueva venta</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={ShoppingCart} label="Total de ventas" value={totalVentas} color="emerald" />
        <StatCard icon={TrendingUp} label="Total vendido" value={`$${totalVendidoGeneral.toFixed(2)}`} color="sky" />
        <StatCard icon={Receipt} label="Fiado acumulado" value={`$${totalFiadoGeneral.toFixed(2)}`} color="amber" />
      </div>

      <div className="bg-slate-900/70 rounded-2xl border border-slate-800 overflow-hidden backdrop-blur-sm">
        {loading ? (
          <div className="p-10 text-center text-slate-400">Cargando ventas...</div>
        ) : ventas.length === 0 ? (
          <div className="p-14 text-center text-slate-400 flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 flex items-center justify-center"><ShoppingCart size={26} className="text-slate-500" /></div>
            <p>No hay ventas registradas todavía.</p>
            <Button onClick={abrirModal} variant="secondary"><Plus size={16} />Registrar la primera</Button>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800/50 border-b border-slate-800 text-left text-slate-400">
                <th className="px-6 py-3.5 font-medium">Cliente</th>
                <th className="px-6 py-3.5 font-medium">Fecha</th>
                <th className="px-6 py-3.5 font-medium">Total</th>
                <th className="px-6 py-3.5 font-medium">Pagado</th>
                <th className="px-6 py-3.5 font-medium">Fiado</th>
                <th className="px-6 py-3.5 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {ventas.map((v) => (
                <tr key={v.id} className="border-b border-slate-800/70 last:border-0 hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center font-semibold text-xs shrink-0">{v.cliente_nombre.charAt(0).toUpperCase()}</div>
                      <span className="font-medium text-slate-100">{v.cliente_nombre}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-slate-400">{new Date(v.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="px-6 py-3.5 font-medium text-slate-200">${Number(v.total).toFixed(2)}</td>
                  <td className="px-6 py-3.5 text-slate-400">${Number(v.monto_pagado).toFixed(2)}</td>
                  <td className="px-6 py-3.5 text-slate-400">${Number(v.monto_fiado).toFixed(2)}</td>
                  <td className="px-6 py-3.5">{Number(v.monto_fiado) > 0 ? <Badge color="amber">Con fiado</Badge> : <Badge color="emerald">Pagada</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nueva venta"
        size="xl"
        footer={
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-400">Items: <span className="text-slate-200 font-medium">{carrito.reduce((a, i) => a + i.cantidad, 0)}</span></span>
              <span className="text-slate-400">Total: <span className="text-slate-100 font-bold text-base">${total.toFixed(2)}</span></span>
              {fiado > 0 && <span className="text-amber-400">Fiado: ${fiado.toFixed(2)}</span>}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button type="submit" form="form-venta" disabled={guardando || !clienteId || carrito.length === 0}>
                {guardando ? 'Guardando...' : 'Registrar venta'}
              </Button>
            </div>
          </div>
        }
      >
        <form id="form-venta" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Columna izquierda: cliente + productos */}
          <div className="lg:col-span-3 space-y-5">
            {/* Cliente */}
            <section className="rounded-xl border border-slate-800 bg-slate-800/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-slate-200">Cliente</label>
                {clienteSeleccionado && (
                  <button type="button" onClick={() => { setClienteId(''); setClienteBusqueda(''); }} className="text-xs text-slate-400 hover:text-slate-200">Cambiar</button>
                )}
              </div>

              {clienteSeleccionado ? (
                <div className="flex items-center gap-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-semibold text-sm">{clienteSeleccionado.nombre.charAt(0).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-100 truncate">{clienteSeleccionado.nombre}</div>
                    <div className="text-xs text-slate-400 truncate">{clienteSeleccionado.telefono || 'Sin teléfono'}{clienteSeleccionado.deuda_total > 0 ? ` · Debe $${clienteSeleccionado.deuda_total.toFixed(2)}` : ''}</div>
                  </div>
                  <Check size={16} className="text-emerald-400 shrink-0" />
                </div>
              ) : (
                <>
                  <div className="relative mb-2">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={clienteBusqueda}
                      onChange={(e) => setClienteBusqueda(e.target.value)}
                      placeholder="Buscar cliente por nombre o teléfono..."
                      className={`${inputCls} pl-9 pr-3 py-2.5`}
                      autoFocus
                    />
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {clientesFiltrados.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2 px-1">No se encontraron clientes.</p>
                    ) : clientesFiltrados.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => { setClienteId(String(c.id)); setClienteBusqueda(''); }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 text-left transition-colors"
                      >
                        <div className="w-7 h-7 rounded-md bg-sky-500/15 text-sky-400 flex items-center justify-center text-xs font-semibold">{c.nombre.charAt(0).toUpperCase()}</div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm text-slate-200 truncate">{c.nombre}</div>
                          <div className="text-xs text-slate-500 truncate">{c.telefono || 'Sin teléfono'}</div>
                        </div>
                        {c.deuda_total > 0 && <span className="text-[11px] text-amber-400 shrink-0">Debe ${c.deuda_total.toFixed(2)}</span>}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Productos */}
            <section className="rounded-xl border border-slate-800 bg-slate-800/20 p-4">
              <label className="text-sm font-medium text-slate-200 block mb-3">Productos</label>
              <div className="relative mb-3">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={productoBusqueda}
                  onChange={(e) => setProductoBusqueda(e.target.value)}
                  placeholder="Buscar producto..."
                  className={`${inputCls} pl-9 pr-3 py-2.5`}
                />
              </div>
              <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2">
                {productosFiltrados.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2 px-1 col-span-full">No hay productos disponibles.</p>
                ) : productosFiltrados.map((p) => {
                  const enCarrito = carrito.find((i) => i.producto_id === p.id);
                  const agotadoEnCarrito = enCarrito && enCarrito.cantidad >= p.stock;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => agregarAlCarrito(p)}
                      disabled={agotadoEnCarrito}
                      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-700/60 bg-slate-900/40 hover:bg-slate-800 hover:border-slate-600 disabled:opacity-45 disabled:cursor-not-allowed text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm text-slate-200 truncate">{p.nombre}</div>
                        <div className="text-xs text-slate-500">{p.stock} disp.</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-medium text-emerald-400">${Number(p.precio_venta).toFixed(2)}</span>
                        <span className="w-6 h-6 rounded-md bg-slate-800 flex items-center justify-center text-slate-300"><PackagePlus size={13} /></span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Columna derecha: carrito + pago */}
          <div className="lg:col-span-2 space-y-4">
            <section className="rounded-xl border border-slate-800 bg-slate-800/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-slate-200">Carrito</label>
                <span className="text-xs text-slate-500">{carrito.length} {carrito.length === 1 ? 'producto' : 'productos'}</span>
              </div>

              {carrito.length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-sm border border-dashed border-slate-700 rounded-lg">
                  Selecciona productos para agregarlos
                </div>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {carrito.map((item) => (
                    <div key={item.producto_id} className="rounded-lg bg-slate-900/50 border border-slate-700/50 px-3 py-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm text-slate-200 truncate">{item.nombre}</div>
                          <div className="text-xs text-slate-500">${item.precio_venta.toFixed(2)} c/u</div>
                        </div>
                        <button type="button" onClick={() => quitarDelCarrito(item.producto_id)} className="text-slate-500 hover:text-red-400 p-0.5"><X size={14} /></button>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-slate-700 rounded-lg bg-slate-800/80">
                          <button type="button" onClick={() => ajustarCantidad(item.producto_id, -1)} className="px-2 py-1 text-slate-400 hover:text-slate-200"><Minus size={13} /></button>
                          <span className="w-7 text-center text-sm text-slate-200">{item.cantidad}</span>
                          <button type="button" onClick={() => ajustarCantidad(item.producto_id, 1)} disabled={item.cantidad >= item.stock} className="px-2 py-1 text-slate-400 hover:text-slate-200 disabled:opacity-30"><Plus size={13} /></button>
                        </div>
                        <span className="text-sm font-medium text-slate-100">${(item.precio_venta * item.cantidad).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-800/20 p-4 space-y-3">
              <label className="text-sm font-medium text-slate-200 block">Pago</label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setMontoPagado('0')} className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-colors ${pagado === 0 && total > 0 ? 'bg-amber-500/15 border-amber-500/30 text-amber-300' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}>Sin pago</button>
                <button type="button" onClick={() => setMontoPagado(total.toFixed(2))} className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-colors ${pagado === total && total > 0 ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'border-slate-700 text-slate-400 hover:bg-slate-800'}`}>Pago completo</button>
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Monto recibido</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={total}
                  placeholder="0.00"
                  value={montoPagado}
                  onChange={(e) => setMontoPagado(e.target.value)}
                  className={`${inputCls} px-3.5 py-2.5`}
                />
              </div>
              <div className="space-y-1.5 pt-1 text-sm">
                <div className="flex justify-between text-slate-400"><span>Total</span><span className="text-slate-200">${total.toFixed(2)}</span></div>
                <div className="flex justify-between text-slate-400"><span>Pagado</span><span className="text-slate-200">${pagado.toFixed(2)}</span></div>
                <div className="flex justify-between font-medium"><span className={fiado > 0 ? 'text-amber-400' : 'text-emerald-400'}>{fiado > 0 ? 'Queda fiado' : 'Sin deuda'}</span><span className={fiado > 0 ? 'text-amber-400' : 'text-emerald-400'}>${fiado.toFixed(2)}</span></div>
              </div>
            </section>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default VentasPage;
