import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { verificarConexion } from "./config/db.js";
import productoRoutes from "./routes/productoRoutes.js";
import clienteRoutes from "./routes/clienteRoutes.js";
import ventaRoutes from "./routes/ventaRoutes.js";
import deudaRoutes from "./routes/deudaRoutes.js";
import reporteRoutes from "./routes/reporteRoutes.js";

dotenv.config();

const app = express();

// CORS: admite CORS_ORIGIN (lista separada por comas, para despliegue) y
// FRONTEND_ORIGIN (un solo origen). Sin configuración, permite cualquier origen
// para no romper el desarrollo local.
const origenes = (process.env.CORS_ORIGIN || process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(
  cors(
    origenes.length
      ? {
          origin(origen, callback) {
            if (!origen || origenes.includes(origen)) return callback(null, true);
            return callback(new Error("Origen no permitido por CORS"));
          },
        }
      : undefined,
  ),
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.json({ mensaje: "Servidor funcionando correctamente" });
});

app.get("/health", async (_req, res) => {
  try {
    await verificarConexion();
    res.json({ ok: true, servicio: "store-app-api" });
  } catch {
    res.status(503).json({ ok: false, servicio: "store-app-api" });
  }
});

app.use("/api/productos", productoRoutes);
app.use("/api/clientes", clienteRoutes);
app.use("/api/ventas", ventaRoutes);
app.use("/api/deudas", deudaRoutes);
app.use("/api/reportes", reporteRoutes);

// Rutas inexistentes y errores inesperados siempre responden JSON,
// nunca HTML (evita errores opacos en el frontend).
app.use((_req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

app.use((error, _req, res, _next) => {
  if (error?.message === "Origen no permitido por CORS") {
    return res.status(403).json({ error: error.message });
  }
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON inválido en el cuerpo de la petición" });
  }
  console.error(error);
  res.status(error.status || 500).json({
    error: error.publicMessage || "Error interno del servidor",
  });
});

const PORT = process.env.PORT || 3000;

verificarConexion()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("No se pudo conectar a PostgreSQL:", error.message);
    process.exit(1);
  });
