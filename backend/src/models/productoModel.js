import pool from '../config/db.js';

// Obtener productos activos
export const getAllProductos = async ({ incluirInactivos = false } = {}) => {
  const where = incluirInactivos ? '' : 'WHERE activo = TRUE';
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
  const result = await pool.query(
    `INSERT INTO productos (nombre, descripcion, precio_costo, precio_venta, stock, activo)
     VALUES ($1, $2, $3, $4, $5, TRUE)
     RETURNING *`,
    [nombre, descripcion, precio_costo, precio_venta, stock]
  );
  return result.rows[0];
};

// Actualizar un producto (solo activos por defecto; no cambia activo)
export const updateProducto = async (id, { nombre, descripcion, precio_costo, precio_venta, stock }) => {
  const result = await pool.query(
    `UPDATE productos
     SET nombre = $1, descripcion = $2, precio_costo = $3, precio_venta = $4, stock = $5
     WHERE id = $6 AND activo = TRUE
     RETURNING *`,
    [nombre, descripcion, precio_costo, precio_venta, stock, id]
  );
  return result.rows[0];
};

// Borrado lógico: desactiva el producto para conservar historial de ventas
export const deleteProducto = async (id) => {
  const result = await pool.query(
    'UPDATE productos SET activo = FALSE WHERE id = $1 AND activo = TRUE RETURNING *',
    [id]
  );
  return result.rows[0];
};