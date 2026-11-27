import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";
import Badge from "./Badge";
import { InfoRow, LoadingState } from "./ui";
import * as ventasApi from "../api/ventas";

const money = (valor) => `$${Number(valor || 0).toFixed(2)}`;
const fecha = (valor) =>
  valor
    ? new Date(valor).toLocaleString("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

function DetalleVentaModal({ ventaId, open, onClose }) {
  const [venta, setVenta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !ventaId) return undefined;
    let cancelado = false;

    const cargar = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await ventasApi.getVenta(ventaId);
        if (!cancelado) setVenta(data);
      } catch (err) {
        console.error("Error al cargar el detalle de la venta:", err);
        if (!cancelado) setError("No se pudo cargar el detalle de esta venta.");
      } finally {
        if (!cancelado) setLoading(false);
      }
    };

    queueMicrotask(cargar);
    return () => {
      cancelado = true;
    };
  }, [open, ventaId]);

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      size="lg"
      title={venta ? `Venta #${venta.id}` : "Detalle de venta"}
      subtitle={venta ? `${venta.cliente_nombre} · ${fecha(venta.fecha)}` : undefined}
      footer={
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      {loading ? (
        <LoadingState label="Cargando productos..." />
      ) : error ? (
        <p className="py-10 text-center text-sm text-rose-600">{error}</p>
      ) : venta ? (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{money(venta.total)}</p>
            </div>
            <div className="rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-600">Pagado</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-brand-700">
                {money(venta.monto_pagado)}
              </p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600">Fiado</p>
              <p className="mt-1 text-lg font-bold tabular-nums text-amber-700">
                {money(venta.monto_fiado)}
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Package size={14} className="text-brand-500" />
                Productos que se llevó
              </p>
              <Badge color="slate">{venta.detalles?.length || 0} items</Badge>
            </div>

            {venta.detalles?.length ? (
              <div className="overflow-hidden rounded-xl border border-slate-100">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="ui-th">Producto</th>
                      <th className="ui-th text-right">Cant.</th>
                      <th className="ui-th text-right">Precio unit.</th>
                      <th className="ui-th text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {venta.detalles.map((detalle) => (
                      <tr key={detalle.id} className="ui-row">
                        <td className="ui-td font-medium text-slate-800">{detalle.producto_nombre}</td>
                        <td className="ui-td text-right tabular-nums text-slate-500">{detalle.cantidad}</td>
                        <td className="ui-td text-right tabular-nums text-slate-500">
                          {money(detalle.precio_unitario)}
                        </td>
                        <td className="ui-td text-right font-semibold tabular-nums text-slate-900">
                          {money(Number(detalle.precio_unitario) * Number(detalle.cantidad))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-400">
                No hay productos registrados en esta venta.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-100 px-4 py-2">
            <InfoRow
              label="Ganancia estimada"
              value={money(
                (venta.detalles || []).reduce(
                  (acc, d) =>
                    acc +
                    (Number(d.precio_unitario) - Number(d.costo_unitario || 0)) *
                      Number(d.cantidad),
                  0,
                ),
              )}
              strong
            />
            <InfoRow
              label="Fecha de registro"
              value={fecha(venta.fecha)}
            />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export default DetalleVentaModal;
