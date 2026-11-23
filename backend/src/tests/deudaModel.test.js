import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../config/db.js', () => {
  const mockClient = { query: vi.fn(), release: vi.fn() };
  const mockPool = { connect: vi.fn(async () => mockClient), query: vi.fn() };
  return { default: mockPool, __mockClient: mockClient };
});

import { crearAbono } from '../models/deudaModel.js';
import { __mockClient as mockClient } from '../config/db.js';

describe('crearAbono', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClient.query.mockReset();
    mockClient.release.mockReset();
  });

  it('rechaza abono mayor al pendiente', async () => {
    mockClient.query
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: 1, estado: 'pendiente', monto_pendiente: 50 }] });

    await expect(crearAbono(1, 60)).rejects.toThrow(/no puede ser mayor/);
    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
  });

  it('marca deuda como pagada cuando abono cubre saldo', async () => {
    mockClient.query
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ rows: [{ id: 1, estado: 'pendiente', monto_pendiente: 50 }] })
      .mockResolvedValueOnce({ rows: [{ id: 10, monto: 50 }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, estado: 'pagada', monto_pendiente: 0 }] })
      .mockResolvedValueOnce({});

    const result = await crearAbono(1, 50);
    expect(result.deuda.estado).toBe('pagada');
    expect(mockClient.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE deudas SET monto_pendiente'),
      [0, 'pagada', 1]
    );
  });
});
