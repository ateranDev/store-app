import api from "./axios";

// Los filtros se envían al backend: la paginación/el historial no se calculan
// en el navegador, así la tabla no crece sin límite.
export const getVentas = async (filtros = {}) => {
  const params = {};
  if (filtros.fechaInicio) params.fecha_inicio = filtros.fechaInicio;
  if (filtros.fechaFin) params.fecha_fin = filtros.fechaFin;
  if (filtros.clienteId) params.cliente_id = filtros.clienteId;

  const { data } = await api.get("/ventas", { params });
  return data;
};

export const getVenta = async (id) => {
  const { data } = await api.get(`/ventas/${id}`);
  return data;
};

export const createVenta = async (venta) => {
  const { data } = await api.post("/ventas", venta);
  return data;
};
