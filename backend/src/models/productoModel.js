import pool from '../config/db.js';

let soportaActivo;

/**
 * La base puede venir del esquema original (sin columna `activo`) o del
 * esquema nuevo (borrado lógico). Detectamos la columna una sola vez y
 * adaptamos las consultas: no se ejecuta ningún ALTER, por lo que no se
 * tocan los productos, clientes ni pagos guardados.
 */
const tieneColumnaActivo = async () => {
  if (soportaActivo === undefined) {
    try {
      const { rows } = await pool.query(
        `SELECT 1
         FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'productos'
           AND column_name = 'activo'
         LIMIT 1`
      );
      soportaActivo = rows.length > 0;
    } catch (error) {
      console.error('No se pudo detectar la columna activo:', error.message);
      soportaActivo = false;
    }
  }
  return soportaActivo;
};

// Obtener productos activos (en esquemas sin `activo`, devuelve todos)
export const getAllProductos = async ({ incluirInactivos = false } = {}) => {
  const conActivo = await tieneColumnaActivo();
  const where = conActivo && !incluirInactivos ? 'WHERE activo = TRUE' : '';
  const result = await pool.query(`SELECT * FROM productos ${where} ORDER BY id ASC`);
  return result.rows;
};

// Obtener un producto por id
export const getProductoById = async (id) => {
  const result = await pool.query('SELECT * FROM productos WHERE id = $1', [id]);
  return result.rows[0];
};

// Crear un producto
export const createProducto = async ({ nombre, descripcion, precio_costo, precio_venta, stock }) => {
  const conActivo = await tieneColumnaActivo();
  const columnas = conActivo
    ? 'nombre, descripcion, precio_costo, precio_venta, stock, activo'
    : 'nombre, descripcion, precio_costo, precio_venta, stock';
  const valores = conActivo ? '$1, $2, $3, $4, $5, TRUE' : '$1, $2, $3, $4, $5';

  const result = await pool.query(
    `INSERT INTO productos (${columnas})
     VALUES (${valores})
     RETURNING *`,
    [nombre, descripcion, precio_costo, precio_venta, stock]
  );
  return result.rows[0];
};

// Actualizar un producto (no cambia `activo`; en esquemas nuevos solo activos)
export const updateProducto = async (id, { nombre, descripcion, precio_costo, precio_venta, stock }) => {
  const conActivo = await tieneColumnaActivo();
  const filtro = conActivo ? ' AND activo = TRUE' : '';

  const result = await pool.query(
    `UPDATE productos
     SET nombre = $1, descripcion = $2, precio_costo = $3, precio_venta = $4, stock = $5
     WHERE id = $6${filtro}
     RETURNING *`,
    [nombre, descripcion, precio_costo, precio_venta, stock, id]
  );
  return result.rows[0];
};

// Borrado lógico si la columna existe; si no, borrado normal (esquema original)
export const deleteProducto = async (id) => {
  const conActivo = await tieneColumnaActivo();
  const sql = conActivo
    ? 'UPDATE productos SET activo = FALSE WHERE id = $1 AND activo = TRUE RETURNING *'
    : 'DELETE FROM productos WHERE id = $1 RETURNING *';

  const result = await pool.query(sql, [id]);
  return result.rows[0];
};
