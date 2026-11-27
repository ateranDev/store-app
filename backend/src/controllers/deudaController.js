import * as DeudaModel from '../models/deudaModel.js';
import { esIdValido, parseMonto } from '../utils/validators.js';

export const getDeudas = async (req, res) => {
  try {
    const deudas = await DeudaModel.getDeudasPendientes();
    res.json(deudas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener las deudas' });
  }
};

export const getDeudaTotal = async (req, res) => {
  try {
    if (!esIdValido(req.params.clienteId)) {
      return res.status(400).json({ error: 'clienteId inválido' });
    }
    const total = await DeudaModel.getDeudaTotalCliente(req.params.clienteId);
    res.json({ cliente_id: Number(req.params.clienteId), deuda_total: total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al calcular la deuda total' });
  }
};

export const getDeudasCliente = async (req, res) => {
  try {
    if (!esIdValido(req.params.clienteId)) {
      return res.status(400).json({ error: 'clienteId inválido' });
    }
    const deudas = await DeudaModel.getDeudasPorCliente(req.params.clienteId);
    res.json(deudas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener las deudas del cliente' });
  }
};

export const postAbono = async (req, res) => {
  try {
    const monto = parseMonto(req.body?.monto);

    if (!esIdValido(req.params.deudaId)) {
      return res.status(400).json({ error: 'deudaId inválido' });
    }
    if (monto === null) {
      return res.status(400).json({
        error: 'El monto del abono debe ser mayor a 0 y tener máximo 2 decimales',
      });
    }

    const resultado = await DeudaModel.crearAbono(req.params.deudaId, monto);
    res.status(201).json(resultado);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/** Pago global de la cuenta de un cliente: una sola transacción atómica. */
export const postAbonoGlobal = async (req, res) => {
  try {
    const monto = parseMonto(req.body?.monto);

    if (!esIdValido(req.params.clienteId)) {
      return res.status(400).json({ error: 'clienteId inválido' });
    }
    if (monto === null) {
      return res.status(400).json({
        error: 'El monto del abono debe ser mayor a 0 y tener máximo 2 decimales',
      });
    }

    const resultado = await DeudaModel.crearAbonoGlobalCliente(
      req.params.clienteId,
      monto
    );
    res.status(201).json(resultado);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getAbonos = async (req, res) => {
  try {
    if (!esIdValido(req.params.deudaId)) {
      return res.status(400).json({ error: 'deudaId inválido' });
    }
    const abonos = await DeudaModel.getAbonosPorDeuda(req.params.deudaId);
    res.json(abonos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los abonos' });
  }
};

/** Historial de abonos de un cliente (para el modal de ventas/fiados). */
export const getAbonosCliente = async (req, res) => {
  try {
    if (!esIdValido(req.params.clienteId)) {
      return res.status(400).json({ error: 'clienteId inválido' });
    }
    const abonos = await DeudaModel.getAbonosPorCliente(req.params.clienteId);
    res.json(abonos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los abonos del cliente' });
  }
};
