import pool from '../config/db.js';

// Incluye el saldo pendiente en la misma consulta: evita hacer una petición
// por cliente desde el frontend (problema N+1) y mantiene el saldo siempre
// actualizado en Clientes y Ventas.
export const getAllClientes = async () => {
  const result = await pool.query(
    `SELECT c.*,
            COALESCE(SUM(
              CASE WHEN d.estado = 'pendiente' AND d.monto_pendiente > 0
                   THEN d.monto_pendiente ELSE 0 END
            ), 0) AS deuda_total
     FROM clientes c
     LEFT JOIN deudas d ON d.cliente_id = c.id
     GROUP BY c.id
     ORDER BY c.id ASC`
  );
  // pg devuelve los SUM como string; el frontend espera número.
  return result.rows.map((row) => ({ ...row, deuda_total: Number(row.deuda_total) }));
};

export const getClienteById = async (id) => {
  const result = await pool.query('SELECT * FROM clientes WHERE id = $1', [id]);
  return result.rows[0];
};

export const createCliente = async ({ nombre, telefono, direccion }) => {
  const result = await pool.query(
    `INSERT INTO clientes (nombre, telefono, direccion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [nombre, telefono, direccion]
  );
  return result.rows[0];
};

export const updateCliente = async (id, { nombre, telefono, direccion }) => {
  const result = await pool.query(
    `UPDATE clientes
     SET nombre = $1, telefono = $2, direccion = $3
     WHERE id = $4
     RETURNING *`,
    [nombre, telefono, direccion, id]
  );
  return result.rows[0];
};

export const deleteCliente = async (id) => {
  const result = await pool.query('DELETE FROM clientes WHERE id = $1 RETURNING *', [id]);
  return result.rows[0];
};