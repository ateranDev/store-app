import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../config/db.js', () => {
  const mockClient = { query: vi.fn(), release: vi.fn() };
  const mockPool = { connect: vi.fn(async () => mockClient), query: vi.fn() };
  return { default: mockPool, __mockClient: mockClient, __mockPool: mockPool };
});

import { crearVentaTransaccion } from '../models/ventaModel.js';
import { __mockClient as mockClient } from '../config/db.js';

describe('crearVentaTransaccion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClient.query.mockReset();
    mockClient.release.mockReset();
  });

  it('rechaza producto desactivado', async () => {
    mockClient.query
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'P', stock: 5, activo: false, precio_venta: 10, precio_costo: 5 }] });

    await expect(
      crearVentaTransaccion({ cliente_id: 1, productos: [{ producto_id: 1, cantidad: 1 }], monto_pagado: 10 })
    ).rejects.toThrow(/desactivado/);

    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
    expect(mockClient.release).toHaveBeenCalled();
  });

  it('rechaza stock insuficiente', async () => {
    mockClient.query
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'P', stock: 1, activo: true, precio_venta: 10, precio_costo: 5 }] });

    await expect(
      crearVentaTransaccion({ cliente_id: 1, productos: [{ producto_id: 1, cantidad: 2 }], monto_pagado: 20 })
    ).rejects.toThrow(/Stock insuficiente/);
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
  });

  it('crea venta y deuda cuando hay fiado', async () => {
    mockClient.query
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'P', stock: 10, activo: true, precio_venta: 10, precio_costo: 6 }] })
      .mockResolvedValueOnce({ rows: [{ id: 99, total: 20, monto_pagado: 5, monto_fiado: 15 }] })
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: 7, estado: 'pendiente' }] })
      .mockResolvedValueOnce({});

    const result = await crearVentaTransaccion({
      cliente_id: 2,
      productos: [{ producto_id: 1, cantidad: 2 }],
      monto_pagado: 5,
      fecha_vencimiento: '2026-12-01',
    });

    expect(result.venta.id).toBe(99);
    expect(result.deuda.id).toBe(7);
    expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
    expect(mockClient.release).toHaveBeenCalled();
  });
});
