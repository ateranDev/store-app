import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

const hasDiscreteConfig = Boolean(process.env.DB_HOST || process.env.DB_USER || process.env.DB_NAME);
const useDatabaseUrl = Boolean(process.env.DATABASE_URL) && (!hasDiscreteConfig || process.env.DB_USE_URL === 'true');

const pool = new Pool(
  useDatabaseUrl
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
      }
    : {
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        database: process.env.DB_NAME,
      }
);

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de PostgreSQL:', err.message);
});

export const verificarConexion = async () => {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    console.log('Conectado a PostgreSQL correctamente');
  } finally {
    client.release();
  }
};

export default pool;