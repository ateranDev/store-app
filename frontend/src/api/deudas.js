import api from './axios';

export const getDeudasPendientes = async () => {
  const { data } = await api.get('/deudas');
  return data;
};

export const getAbonosPorDeuda = async (deudaId) => {
  const { data } = await api.get(`/deudas/${deudaId}/abonos`);
  return data;
};

// Historial completo de deudas (pendientes + pagadas) de un cliente.
export const getDeudasCliente = async (clienteId) => {
  const { data } = await api.get(`/deudas/cliente/${clienteId}`);
  return data;
};

// Todos los abonos del cliente en una sola petición.
export const getAbonosCliente = async (clienteId) => {
  const { data } = await api.get(`/deudas/cliente/${clienteId}/abonos`);
  return data;
};

export const crearAbono = async (deudaId, monto) => {
  const { data } = await api.post(`/deudas/${deudaId}/abonos`, { monto });
  return data;
};

// Pago global de la cuenta de un cliente (una sola transacción en el backend).
export const crearAbonoGlobalCliente = async (clienteId, monto) => {
  const { data } = await api.post(`/deudas/cliente/${clienteId}/abonos`, { monto });
  return data;
};