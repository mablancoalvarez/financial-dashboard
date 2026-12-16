import { Router } from 'express';
import { z } from 'zod';
import { hashPassword } from '../auth/password.js';
import type { UserRepository } from '../users/repository.js';

// Never trust what the client sends: validate the shape of the body first.
const registerSchema = z.object({
  email: z.email().transform((email) => email.toLowerCase()),
  password: z.string().min(12, 'Password must be at least 12 characters'),
  name: z.string().trim().min(1).max(100),
});

export function authRouter(users: UserRepository) {
  const router = Router();

  // POST /api/auth/register
  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid data', details: z.flattenError(parsed.error).fieldErrors });
      return;
    }
    const { email, password, name } = parsed.data;

    if (await users.findByEmail(email)) {
      // 409 = "Conflict": the resource already exists.
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const user = await users.create({ email, name, passwordHash: await hashPassword(password) });

    // Only return safe fields: the password hash never leaves the server.
    res.status(201).json({ id: user.id, email: user.email, name: user.name });
  });

  return router;
}
