import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { verificarConexion } from './config/db.js';
import productoRoutes from './routes/productoRoutes.js';
import clienteRoutes from './routes/clienteRoutes.js';
import ventaRoutes from './routes/ventaRoutes.js';
import deudaRoutes from './routes/deudaRoutes.js';
import reporteRoutes from './routes/reporteRoutes.js';

dotenv.config();

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins
      ? {
          origin(origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
            return callback(new Error('Origen no permitido por CORS'));
          },
        }
      : undefined
  )
);
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.json({ mensaje: 'Servidor funcionando correctamente' });
});

app.get('/health', async (req, res) => {
  try {
    await verificarConexion();
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.use('/api/productos', productoRoutes);
app.use('/api/clientes', clienteRoutes);
app.use('/api/ventas', ventaRoutes);
app.use('/api/deudas', deudaRoutes);
app.use('/api/reportes', reporteRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  if (err.message === 'Origen no permitido por CORS') {
    return res.status(403).json({ error: err.message });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: err.publicMessage || 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;

verificarConexion()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('No se pudo conectar a PostgreSQL:', err.message);
    process.exit(1);
  });