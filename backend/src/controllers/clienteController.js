import * as ClienteModel from '../models/clienteModel.js';
import { esIdValido, respuestaErrorDB } from '../utils/validators.js';

export const getClientes = async (req, res) => {
  try {
    const clientes = await ClienteModel.getAllClientes();
    res.json(clientes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los clientes' });
  }
};

export const getCliente = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de cliente inválido' });
    }
    const cliente = await ClienteModel.getClienteById(req.params.id);
    if (!cliente) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    res.json(cliente);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener el cliente' });
  }
};

export const postCliente = async (req, res) => {
  try {
    const nombre = String(req.body?.nombre ?? '').trim();

    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const nuevoCliente = await ClienteModel.createCliente({
      nombre,
      telefono: req.body?.telefono || null,
      direccion: req.body?.direccion || null,
    });
    res.status(201).json(nuevoCliente);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el cliente' });
  }
};

export const putCliente = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de cliente inválido' });
    }
    const nombre = String(req.body?.nombre ?? '').trim();
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const clienteActualizado = await ClienteModel.updateCliente(req.params.id, {
      nombre,
      telefono: req.body?.telefono || null,
      direccion: req.body?.direccion || null,
    });

    if (!clienteActualizado) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }

    res.json(clienteActualizado);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar el cliente' });
  }
};

export const deleteClienteController = async (req, res) => {
  try {
    if (!esIdValido(req.params.id)) {
      return res.status(400).json({ error: 'id de cliente inválido' });
    }
    const clienteEliminado = await ClienteModel.deleteCliente(req.params.id);
    if (!clienteEliminado) {
      return res.status(404).json({ error: 'Cliente no encontrado' });
    }
    res.json({ mensaje: 'Cliente eliminado correctamente', cliente: clienteEliminado });
  } catch (error) {
    return respuestaErrorDB(res, error, 'Error al eliminar el cliente');
  }
};
