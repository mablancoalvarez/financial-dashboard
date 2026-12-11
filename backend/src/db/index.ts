import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file: fall back to the system environment variables.
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Copy backend/.env.example to backend/.env and fill it in.');
}

// "db" is the object the rest of the backend uses to run queries.
// Passing the schema lets TypeScript know every table and column.
export const db = drizzle(process.env.DATABASE_URL, { schema });
