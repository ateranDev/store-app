import pool from '../config/db.js';
import { aCentavos, aPesos } from '../utils/validators.js';

// Todas las deudas pendientes (vista general).
// El filtro de monto > 0 es una red de seguridad para registros históricos
// que quedaron en estado 'pendiente' con saldo 0 por errores de redondeo.
export const getDeudasPendientes = async () => {
  const result = await pool.query(
    `SELECT d.*, c.nombre AS cliente_nombre, v.fecha AS fecha_venta
     FROM deudas d
     JOIN clientes c ON c.id = d.cliente_id
     JOIN ventas v ON v.id = d.venta_id
     WHERE d.estado = 'pendiente' AND d.monto_pendiente > 0
     ORDER BY d.fecha_vencimiento ASC NULLS LAST, d.id ASC`
  );
  return result.rows;
};

// Deuda total de un cliente (un solo número)
export const getDeudaTotalCliente = async (cliente_id) => {
  const result = await pool.query(
    `SELECT COALESCE(SUM(monto_pendiente), 0) AS deuda_total
     FROM deudas
     WHERE cliente_id = $1 AND estado = 'pendiente' AND monto_pendiente > 0`,
    [cliente_id]
  );
  return Number(result.rows[0].deuda_total);
};

// Totales de deuda de varios clientes en UNA sola consulta (evita N+1).
export const getTotalesDeudaPorClientes = async (clientesIds = []) => {
  if (!clientesIds.length) return new Map();

  const result = await pool.query(
    `SELECT cliente_id, SUM(monto_pendiente) AS deuda_total
     FROM deudas
     WHERE estado = 'pendiente' AND monto_pendiente > 0
       AND cliente_id = ANY($1::int[])
     GROUP BY cliente_id`,
    [clientesIds]
  );

  return new Map(
    result.rows.map((fila) => [fila.cliente_id, Number(fila.deuda_total)])
  );
};

// Historial COMPLETO de deudas de un cliente (pendientes y pagadas).
// Los abonos se agregan con LATERAL: una sola consulta, sin N+1.
export const getDeudasPorCliente = async (cliente_id) => {
  const result = await pool.query(
    `SELECT d.*, v.fecha AS fecha_venta,
            COALESCE(a.total_abonado, 0) AS total_abonado,
            COALESCE(a.cantidad_abonos, 0)::int AS cantidad_abonos,
            a.fecha_ultimo_abono
     FROM deudas d
     JOIN ventas v ON v.id = d.venta_id
     LEFT JOIN LATERAL (
       SELECT SUM(monto) AS total_abonado,
              COUNT(*)::int AS cantidad_abonos,
              MAX(fecha) AS fecha_ultimo_abono
       FROM abonos
       WHERE deuda_id = d.id
     ) a ON TRUE
     WHERE d.cliente_id = $1
     ORDER BY d.fecha_creacion DESC, d.id DESC`,
    [cliente_id]
  );
  return result.rows;
};

// Todos los abonos del cliente con la deuda/venta a la que pertenecen.
// Alimenta la pestaña "Abonos" del historial crediticio.
export const getAbonosPorCliente = async (cliente_id) => {
  const result = await pool.query(
    `SELECT a.*, d.estado AS deuda_estado, d.monto_original,
            v.fecha AS fecha_venta, v.id AS venta_id
     FROM abonos a
     JOIN deudas d ON d.id = a.deuda_id
     JOIN ventas v ON v.id = d.venta_id
     WHERE d.cliente_id = $1
     ORDER BY a.fecha DESC, a.id DESC`,
    [cliente_id]
  );
  return result.rows;
};

// Obtener una deuda por id (para validar antes de abonar)
export const getDeudaById = async (id) => {
  const result = await pool.query('SELECT * FROM deudas WHERE id = $1', [id]);
  return result.rows[0];
};

// Registrar un abono a UNA deuda (transacción).
// Todo se calcula en centavos para que un pago exacto cierre en 0 y la deuda
// pase a 'pagada', en vez de quedar con un residuo tipo 3.55e-15.
export const crearAbono = async (deuda_id, monto) => {
  const montoCentavos = aCentavos(monto);

  if (!Number.isFinite(montoCentavos) || montoCentavos <= 0) {
    throw new Error('El monto del abono debe ser mayor a 0');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      'SELECT * FROM deudas WHERE id = $1 FOR UPDATE',
      [deuda_id]
    );
    const deuda = rows[0];

    if (!deuda) throw new Error('La deuda no existe');

    const pendienteCentavos = aCentavos(deuda.monto_pendiente);

    if (deuda.estado === 'pagada' || pendienteCentavos <= 0) {
      throw new Error('Esta deuda ya está saldada');
    }
    if (montoCentavos > pendienteCentavos) {
      throw new Error(
        `El abono ($${aPesos(montoCentavos).toFixed(2)}) no puede ser mayor al saldo pendiente ($${aPesos(pendienteCentavos).toFixed(2)})`
      );
    }

    const nuevoPendienteCentavos = pendienteCentavos - montoCentavos;
    const nuevoEstado = nuevoPendienteCentavos === 0 ? 'pagada' : 'pendiente';

    const abonoResult = await client.query(
      `INSERT INTO abonos (deuda_id, monto) VALUES ($1, $2) RETURNING *`,
      [deuda_id, aPesos(montoCentavos)]
    );

    const deudaActualizada = await client.query(
      `UPDATE deudas SET monto_pendiente = $1, estado = $2 WHERE id = $3 RETURNING *`,
      [aPesos(nuevoPendienteCentavos), nuevoEstado, deuda_id]
    );

    await client.query('COMMIT');

    return { abono: abonoResult.rows[0], deuda: deudaActualizada.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Abono global de un cliente en UNA sola transacción.
 * Distribuye el dinero FIFO (deuda más antigua primero) y bloquea todas las
 * deudas del cliente para evitar pagos dobles concurrentes o abonos parciales
 * si falla una de las deudas a mitad del proceso.
 */
export const crearAbonoGlobalCliente = async (cliente_id, monto) => {
  const montoCentavos = aCentavos(monto);

  if (!Number.isFinite(montoCentavos) || montoCentavos <= 0) {
    throw new Error('El monto del abono debe ser mayor a 0');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT d.*
       FROM deudas d
       WHERE d.cliente_id = $1
         AND d.estado = 'pendiente'
         AND d.monto_pendiente > 0
       ORDER BY d.fecha_creacion ASC, d.id ASC
       FOR UPDATE OF d`,
      [cliente_id]
    );

    if (rows.length === 0) {
      throw new Error('El cliente no tiene deudas pendientes');
    }

    const totalPendienteCentavos = rows.reduce(
      (acc, deuda) => acc + aCentavos(deuda.monto_pendiente),
      0
    );

    if (montoCentavos > totalPendienteCentavos) {
      throw new Error(
        `El abono ($${aPesos(montoCentavos).toFixed(2)}) no puede ser mayor al saldo pendiente del cliente ($${aPesos(totalPendienteCentavos).toFixed(2)})`
      );
    }

    const abonos = [];
    const deudasAfectadas = [];
    let restante = montoCentavos;

    for (const deuda of rows) {
      if (restante <= 0) break;

      const pendienteCentavos = aCentavos(deuda.monto_pendiente);
      const abonoCentavos = Math.min(restante, pendienteCentavos);

      const abonoResult = await client.query(
        'INSERT INTO abonos (deuda_id, monto) VALUES ($1, $2) RETURNING *',
        [deuda.id, aPesos(abonoCentavos)]
      );
      abonos.push(abonoResult.rows[0]);

      const nuevoPendienteCentavos = pendienteCentavos - abonoCentavos;
      const deudaActualizada = await client.query(
        `UPDATE deudas SET monto_pendiente = $1, estado = $2 WHERE id = $3 RETURNING *`,
        [
          aPesos(nuevoPendienteCentavos),
          nuevoPendienteCentavos === 0 ? 'pagada' : 'pendiente',
          deuda.id,
        ]
      );
      deudasAfectadas.push(deudaActualizada.rows[0]);

      restante -= abonoCentavos;
    }

    await client.query('COMMIT');

    return {
      abonos,
      deudas: deudasAfectadas,
      saldo_pendiente_cliente: aPesos(totalPendienteCentavos - montoCentavos),
      cuenta_saldada: totalPendienteCentavos === montoCentavos,
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Historial de abonos de una deuda específica
export const getAbonosPorDeuda = async (deuda_id) => {
  const result = await pool.query(
    'SELECT * FROM abonos WHERE deuda_id = $1 ORDER BY fecha ASC',
    [deuda_id]
  );
  return result.rows;
};
