import { Router } from 'express';

/**
 * GET /api/health
 * Tells whether the API is running and can reach the database.
 * Hosting platforms call this endpoint to check the service is alive.
 */
export function healthRouter(pingDatabase: () => Promise<void>) {
  const router = Router();

  router.get('/', async (_req, res) => {
    try {
      await pingDatabase();
      res.json({ status: 'ok', database: 'ok' });
    } catch {
      // 503 = "Service Unavailable": the API is up but a dependency is not.
      res.status(503).json({ status: 'error', database: 'unreachable' });
    }
  });

  return router;
}
