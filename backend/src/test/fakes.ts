import type { NewUser, User, UserRepository } from '../users/repository.js';

/** In-memory UserRepository for tests: behaves like the real one, no database. */
export function fakeUserRepository(): UserRepository & { all(): User[] } {
  const rows: User[] = [];
  return {
    async findByEmail(email) {
      return rows.find((u) => u.email === email);
    },
    async create(user: NewUser) {
      const created: User = { id: rows.length + 1, createdAt: new Date(), ...user };
      rows.push(created);
      return created;
    },
    all: () => rows,
  };
}
