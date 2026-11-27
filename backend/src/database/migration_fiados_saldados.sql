-- ============================================================================
-- Migración: deudas saldadas dejan de aparecer en el módulo de Fiados
-- Ejecutar UNA VEZ en la base de datos existente (idempotente).
-- ============================================================================

-- 1) Sanear registros históricos que quedaron "pendiente" con saldo 0
--    (residuos de coma flotante tipo 3.55e-15 redondeados a 0.00).
UPDATE deudas
SET monto_pendiente = 0,
    estado = 'pagada'
WHERE estado = 'pendiente'
  AND COALESCE(monto_pendiente, 0) <= 0;

-- 2) El saldo nunca puede ser negativo.
ALTER TABLE deudas DROP CONSTRAINT IF EXISTS deudas_monto_pendiente_no_negativo;
ALTER TABLE deudas ADD CONSTRAINT deudas_monto_pendiente_no_negativo
  CHECK (monto_pendiente >= 0);

-- 3) El estado siempre se deriva del saldo, incluso si otro código
--    actualiza la tabla sin pasar por la API. Así no se repite el bug.
CREATE OR REPLACE FUNCTION sincronizar_estado_deuda() RETURNS trigger AS $$
BEGIN
  NEW.monto_pendiente := ROUND(COALESCE(NEW.monto_pendiente, 0), 2);
  NEW.estado := CASE WHEN NEW.monto_pendiente <= 0 THEN 'pagada' ELSE 'pendiente' END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sincronizar_estado_deuda ON deudas;
CREATE TRIGGER trg_sincronizar_estado_deuda
  BEFORE INSERT OR UPDATE OF monto_pendiente ON deudas
  FOR EACH ROW EXECUTE FUNCTION sincronizar_estado_deuda();

-- 4) Índices para las consultas más frecuentes del módulo de fiados.
CREATE INDEX IF NOT EXISTS idx_deudas_cliente_estado
  ON deudas (cliente_id, estado, monto_pendiente);
CREATE INDEX IF NOT EXISTS idx_deudas_estado_vencimiento
  ON deudas (estado, fecha_vencimiento);

-- 5) Alineación con el esquema de despliegue: borrado lógico de productos e
--    índices usados por los filtros de Ventas. `IF NOT EXISTS` la hace segura
--    en bases que ya tenían el esquema anterior.
ALTER TABLE productos ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS idx_ventas_cliente_fecha ON ventas (cliente_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_ventas_fecha ON ventas (fecha DESC);
CREATE INDEX IF NOT EXISTS idx_detalle_ventas_venta ON detalle_ventas (venta_id);
CREATE INDEX IF NOT EXISTS idx_deudas_venta ON deudas (venta_id);
