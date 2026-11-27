// Utilidades de validación compartidas por los controladores.
// Trabajar en centavos evita los errores de coma flotante de JavaScript.

export const aCentavos = (valor) => Math.round(Number(valor) * 100);

export const aPesos = (centavos) => centavos / 100;

/**
 * Convierte un valor recibido por HTTP a un monto válido en pesos.
 * Devuelve null cuando el valor no es numérico, es ≤ 0 o tiene más de 2 decimales.
 */
export const parseMonto = (valor) => {
  if (valor === undefined || valor === null || valor === "") return null;

  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) return null;

  const centavos = aCentavos(numero);
  // Rechaza entradas como 10.001 que se redondearían silenciosamente.
  if (Math.abs(numero * 100 - centavos) > 1e-6) return null;

  return aPesos(centavos);
};

export const esIdValido = (valor) => {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0;
};

export const esFechaValida = (valor) => {
  if (!valor) return true; // es opcional
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
};

/** Convierte errores de PostgreSQL en respuestas HTTP amigables. */
export const respuestaErrorDB = (res, error, mensajeGenerico) => {
  // 23503 = violación de foreign key (intenta borrar algo que está en uso)
  if (error?.code === "23503") {
    return res.status(409).json({
      error: "No se puede eliminar: existen ventas, deudas o abonos asociados. Primero cancelá/esperá a que se salden.",
    });
  }
  // 23505 = violación de unique
  if (error?.code === "23505") {
    return res.status(409).json({ error: "Ya existe un registro con esos datos." });
  }
  console.error(error);
  return res.status(500).json({ error: mensajeGenerico });
};
