import { defineConfig } from 'drizzle-kit';

// Load backend/.env (if present) to get DATABASE_URL.
// Node 22 ships this built in, so there is no need to install "dotenv".
try {
  process.loadEnvFile();
} catch {
  // No .env file: fall back to the system environment variables.
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts', // where the tables are described
  out: './drizzle', // where the generated SQL migrations are written
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
