import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../models/productoModel.js', () => ({
  getAllProductos: vi.fn(),
  getProductoById: vi.fn(),
  createProducto: vi.fn(),
  updateProducto: vi.fn(),
  deleteProducto: vi.fn(),
}));

import * as ProductoModel from '../models/productoModel.js';
import { getProductos, postProducto, putProducto, deleteProductoController } from '../controllers/productoController.js';

const mockRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('productoController', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getProductos devuelve productos activos por defecto', async () => {
    ProductoModel.getAllProductos.mockResolvedValue([{ id: 1, nombre: 'A' }]);
    const req = { query: {} };
    const res = mockRes();
    await getProductos(req, res);
    expect(ProductoModel.getAllProductos).toHaveBeenCalledWith({ incluirInactivos: false });
    expect(res.json).toHaveBeenCalledWith([{ id: 1, nombre: 'A' }]);
  });

  it('postProducto valida campos obligatorios', async () => {
    const res = mockRes();
    await postProducto({ body: { nombre: 'X' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(ProductoModel.createProducto).not.toHaveBeenCalled();
  });

  it('postProducto crea producto con stock por defecto 0', async () => {
    ProductoModel.createProducto.mockResolvedValue({ id: 1, stock: 0 });
    const res = mockRes();
    await postProducto({ body: { nombre: 'X', precio_costo: 1, precio_venta: 2 } }, res);
    expect(ProductoModel.createProducto).toHaveBeenCalledWith({
      nombre: 'X', descripcion: undefined, precio_costo: 1, precio_venta: 2, stock: 0,
    });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('putProducto responde 404 si no existe/activo', async () => {
    ProductoModel.updateProducto.mockResolvedValue(undefined);
    const res = mockRes();
    await putProducto({ params: { id: '9' }, body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('deleteProductoController desactiva producto', async () => {
    ProductoModel.deleteProducto.mockResolvedValue({ id: 1, activo: false });
    const res = mockRes();
    await deleteProductoController({ params: { id: '1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ mensaje: 'Producto desactivado correctamente', producto: { id: 1, activo: false } });
  });
});
