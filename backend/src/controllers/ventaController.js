import * as VentaModel from '../models/ventaModel.js';
import { esFechaValida, esIdValido } from '../utils/validators.js';

export const postVenta = async (req, res) => {
  try {
    const { cliente_id, productos, monto_pagado, fecha_vencimiento } = req.body ?? {};

    if (!esIdValido(cliente_id)) {
      return res.status(400).json({ error: 'cliente_id inválido' });
    }
    if (!Array.isArray(productos) || productos.length === 0) {
      return res.status(400).json({
        error: 'Debe enviar un arreglo de productos con producto_id y cantidad',
      });
    }

    const productosInvalidos = productos.some(
      (item) =>
        !item ||
        !esIdValido(item.producto_id) ||
        !Number.isInteger(Number(item.cantidad)) ||
        Number(item.cantidad) <= 0
    );
    if (productosInvalidos) {
      return res.status(400).json({
        error: 'Cada producto debe tener producto_id válido y cantidad entera mayor a 0',
      });
    }

    if (monto_pagado !== undefined && monto_pagado !== null && monto_pagado !== '') {
      const pagado = Number(monto_pagado);
      if (!Number.isFinite(pagado) || pagado < 0) {
        return res.status(400).json({ error: 'monto_pagado debe ser un número ≥ 0' });
      }
    }
    if (!esFechaValida(fecha_vencimiento)) {
      return res.status(400).json({ error: 'fecha_vencimiento debe tener formato AAAA-MM-DD' });
    }

    const resultado = await VentaModel.crearVentaTransaccion({
      cliente_id,
      productos: productos.map((item) => ({
        producto_id: Number(item.producto_id),
        cantidad: Number(item.cantidad),
      })),
      monto_pagado,
      fecha_vencimiento,
    });

    res.status(201).json(resultado);
  } catch (error) {
    if (error?.code === '23503') {
      return res.status(400).json({ error: 'El cliente o alguno de los productos no existe' });
    }
    console.error(error);
    res.status(400).json({ error: error.message });
  }
};

export const getVentas = async (req, res) => {
  try {
    const { fecha_inicio, fecha_fin, cliente_id, incluir_saldadas } = req.query;

    if (!esFechaValida(fecha_inicio) || !esFechaValida(fecha_fin)) {
      return res.status(400).json({ error: 'Las fechas deben tener formato AAAA-MM-DD' });
    }
    if (fecha_inicio && fecha_fin && fecha_inicio > fecha_fin) {
      return res.status(400).json({ error: 'fecha_inicio no puede ser mayor a fecha_fin' });
    }
    if (cliente_id && !esIdValido(cliente_id)) {
      return res.status(400).json({ error: 'cliente_id inválido' });
    }

    // Por defecto se muestra el historial completo (incluye ventas ya saldadas).
    // `incluir_saldadas=false` permite ocultarlas cuando se pida explícitamente.
    const ventas = await VentaModel.getAllVentas({
      fechaInicio: fecha_inicio || null,
      fechaFin: fecha_fin || null,
      clienteId: cliente_id ? Number(cliente_id) : null,
      incluirSaldadas: incluir_saldadas !== 'false',
    });
    res.json(ventas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener las ventas' });
  }
};

export const getVenta = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de venta inválido' });
    }
    const venta = await VentaModel.getVentaById(req.params.id);
    if (!venta) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }
    res.json(venta);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener la venta' });
  }
};
