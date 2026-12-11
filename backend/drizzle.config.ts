import { defineConfig } from 'drizzle-kit';

// Lee backend/.env (si existe) para tener DATABASE_URL.
// Node 22 lo trae de serie, así que no hace falta instalar "dotenv".
try {
  process.loadEnvFile();
} catch {
  // Sin archivo .env: usamos las variables de entorno del sistema.
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts', // dónde describimos las tablas
  out: './drizzle', // dónde se guardan las migraciones SQL generadas
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
