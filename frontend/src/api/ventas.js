import api from './axios';

export const getVentas = async (params = {}) => {
  const { data } = await api.get('/ventas', { params });
  return data;
};

export const getVenta = async (id) => {
  const { data } = await api.get(`/ventas/${id}`);
  return data;
};

export const createVenta = async (venta) => {
  const { data } = await api.post('/ventas', venta);
  return data;
};