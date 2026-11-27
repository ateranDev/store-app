import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import "./config/db.js";
import productoRoutes from "./routes/productoRoutes.js";
import clienteRoutes from "./routes/clienteRoutes.js";
import ventaRoutes from "./routes/ventaRoutes.js";
import deudaRoutes from "./routes/deudaRoutes.js";
import reporteRoutes from "./routes/reporteRoutes.js";

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, servicio: "store-app-api" });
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
  console.error(error);
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON inválido en el cuerpo de la petición" });
  }
  res.status(500).json({ error: "Error interno del servidor" });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
