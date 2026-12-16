import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { verifyPassword } from '../auth/password.js';
import { fakeUserRepository } from '../test/fakes.js';

function setup() {
  const users = fakeUserRepository();
  const app = createApp({ pingDatabase: async () => {}, users });
  return { app, users };
}

const valid = { email: 'Maria@Example.com', password: 'a-long-password', name: 'María' };

describe('POST /api/auth/register', () => {
  it('creates the user and never returns the password hash', async () => {
    const { app, users } = setup();

    const res = await request(app).post('/api/auth/register').send(valid);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 1, email: 'maria@example.com', name: 'María' });
    const [stored] = users.all();
    expect(stored.passwordHash).not.toBe(valid.password);
    expect(await verifyPassword(stored.passwordHash, valid.password)).toBe(true);
  });

  it('rejects an email that is already registered', async () => {
    const { app } = setup();
    await request(app).post('/api/auth/register').send(valid);

    const res = await request(app).post('/api/auth/register').send({ ...valid, email: 'maria@example.com' });

    expect(res.status).toBe(409);
  });

  it('rejects invalid data', async () => {
    const { app } = setup();

    const res = await request(app).post('/api/auth/register').send({ email: 'not-an-email', password: 'short', name: '' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details)).toEqual(expect.arrayContaining(['email', 'password', 'name']));
  });
});
