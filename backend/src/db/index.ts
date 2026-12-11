import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: usamos las variables de entorno del sistema.
}

if (!process.env.DATABASE_URL) {
  throw new Error('Falta DATABASE_URL. Copia backend/.env.example como backend/.env y rellénalo.');
}

// "db" es el objeto con el que el resto del backend hace consultas.
// Le pasamos el esquema para que TypeScript conozca todas las tablas y columnas.
export const db = drizzle(process.env.DATABASE_URL, { schema });
