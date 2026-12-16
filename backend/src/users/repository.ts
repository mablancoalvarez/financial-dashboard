import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { users } from '../db/schema.js';

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

/**
 * Everything the API needs to do with users, behind one interface.
 * Routes depend on this interface, not on Drizzle, so tests can pass an in-memory fake.
 */
export interface UserRepository {
  findByEmail(email: string): Promise<User | undefined>;
  create(user: NewUser): Promise<User>;
}

export function createUserRepository(db: NodePgDatabase<Record<string, unknown>>): UserRepository {
  return {
    async findByEmail(email) {
      const [user] = await db.select().from(users).where(eq(users.email, email));
      return user;
    },
    async create(user) {
      const [created] = await db.insert(users).values(user).returning();
      return created;
    },
  };
}
