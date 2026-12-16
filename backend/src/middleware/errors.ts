import type { ErrorRequestHandler, RequestHandler } from 'express';

/** Any URL that no route handled ends up here. */
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' });
};

/**
 * Express recognises an error handler by its four parameters.
 * Any error thrown in a route arrives here, so every route answers errors
 * in the same JSON shape and never leaks internal details to the client.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
