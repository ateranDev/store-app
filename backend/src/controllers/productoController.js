import * as ProductoModel from '../models/productoModel.js';
import { esIdValido, respuestaErrorDB } from '../utils/validators.js';

const validarProducto = ({ nombre, precio_costo, precio_venta, stock }) => {
  if (!String(nombre ?? '').trim()) return 'El nombre es obligatorio';

  const costo = Number(precio_costo);
  const venta = Number(precio_venta);
  const unidades = Number(stock);

  if (!Number.isFinite(costo) || costo < 0) return 'precio_costo debe ser ≥ 0';
  if (!Number.isFinite(venta) || venta < 0) return 'precio_venta debe ser ≥ 0';
  if (!Number.isInteger(unidades) || unidades < 0) {
    return 'stock debe ser un entero ≥ 0';
  }
  return null;
};

export const getProductos = async (req, res) => {
  try {
    const productos = await ProductoModel.getAllProductos();
    res.json(productos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los productos' });
  }
};

export const getProducto = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de producto inválido' });
    }
    const producto = await ProductoModel.getProductoById(req.params.id);
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json(producto);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener el producto' });
  }
};

export const postProducto = async (req, res) => {
  try {
    const datos = {
      nombre: String(req.body?.nombre ?? '').trim(),
      descripcion: req.body?.descripcion || null,
      precio_costo: req.body?.precio_costo,
      precio_venta: req.body?.precio_venta,
      stock: req.body?.stock ?? 0,
    };

    const errorValidacion = validarProducto(datos);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const nuevoProducto = await ProductoModel.createProducto(datos);
    res.status(201).json(nuevoProducto);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el producto' });
  }
};

export const putProducto = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de producto inválido' });
    }

    // Se obtiene el registro actual para no sobrescribir campos con NULL
    // cuando el cliente envía un PUT parcial.
    const actual = await ProductoModel.getProductoById(req.params.id);
    if (!actual) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const datos = {
      nombre: String(req.body?.nombre ?? actual.nombre).trim(),
      descripcion: req.body?.descripcion ?? actual.descripcion,
      precio_costo: req.body?.precio_costo ?? actual.precio_costo,
      precio_venta: req.body?.precio_venta ?? actual.precio_venta,
      stock: req.body?.stock ?? actual.stock,
    };

    const errorValidacion = validarProducto(datos);
    if (errorValidacion) {
      return res.status(400).json({ error: errorValidacion });
    }

    const productoActualizado = await ProductoModel.updateProducto(req.params.id, datos);
    res.json(productoActualizado);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar el producto' });
  }
};

export const deleteProductoController = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de producto inválido' });
    }
    const productoEliminado = await ProductoModel.deleteProducto(req.params.id);
    if (!productoEliminado) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json({ mensaje: 'Producto eliminado correctamente', producto: productoEliminado });
  } catch (error) {
    return respuestaErrorDB(res, error, 'Error al eliminar el producto');
  }
};
