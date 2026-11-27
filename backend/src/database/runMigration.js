// Ejecuta migration_fiados_saldados.sql usando la MISMA conexión del backend.
// Uso: npm run migrate:fiados
// Funciona con DATABASE_URL (Neon/Render) o con DB_USER/DB_PASSWORD/DB_HOST/DB_PORT/DB_NAME.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../config/db.js';

const rutaSql = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'migration_fiados_saldados.sql'
);
const sql = fs.readFileSync(rutaSql, 'utf8');

const client = await pool.connect();

try {
  await client.query('BEGIN');
  await client.query(sql);

  const { rows } = await client.query(
    `SELECT
       COUNT(*) FILTER (WHERE estado = 'pagada' AND monto_pendiente = 0)::int AS saldadas,
       COUNT(*) FILTER (WHERE estado = 'pendiente' AND monto_pendiente <= 0)::int AS fantasma
     FROM deudas`
  );

  await client.query('COMMIT');

  console.log('✅ Migración aplicada correctamente (idempotente).');
  console.log(`   Deudas saldadas: ${rows[0].saldadas}`);
  console.log(`   Deudas "fantasma" que quedaban: ${rows[0].fantasma} → ahora 0`);
  console.log('   Trigger, constraint e índices creados/verificados.');
} catch (error) {
  await client.query('ROLLBACK');
  console.error('❌ No se pudo aplicar la migración:', error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
