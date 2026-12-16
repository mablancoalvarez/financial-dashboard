import express from 'express';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { healthRouter } from './routes/health.js';
import type { UserRepository } from './users/repository.js';

type AppDependencies = {
  pingDatabase: () => Promise<void>;
  users: UserRepository;
};

/**
 * Builds the Express app without starting it.
 * Dependencies are passed in, so tests can use fakes instead of a real database.
 */
export function createApp({ pingDatabase, users }: AppDependencies) {
  const app = express();

  app.use(express.json()); // parses JSON request bodies into req.body

  app.use('/api/health', healthRouter(pingDatabase));
  app.use('/api/auth', authRouter(users));

  // These two must be registered last: Express runs middleware in order.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
