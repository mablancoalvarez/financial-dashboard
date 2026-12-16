import { sql } from 'drizzle-orm';
import { createApp } from './app.js';
import { db } from './db/index.js';
import { createUserRepository } from './users/repository.js';

const port = Number(process.env.PORT ?? 3000);

const app = createApp({
  pingDatabase: async () => {
    await db.execute(sql`select 1`);
  },
  users: createUserRepository(db),
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
