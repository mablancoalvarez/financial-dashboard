import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { fakeUserRepository } from './test/fakes.js';

describe('GET /api/health', () => {
  it('returns 200 when the database answers', async () => {
    const app = createApp({ pingDatabase: async () => {}, users: fakeUserRepository() });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('returns 503 when the database is unreachable', async () => {
    const app = createApp({
      pingDatabase: async () => {
        throw new Error('connection refused');
      },
      users: fakeUserRepository(),
    });

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', database: 'unreachable' });
  });
});

describe('unknown routes', () => {
  it('returns a JSON 404', async () => {
    const app = createApp({ pingDatabase: async () => {}, users: fakeUserRepository() });

    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'Not found' });
  });
});
