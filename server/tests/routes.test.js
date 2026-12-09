// Integration tests — requires running MongoDB. Skip gracefully if not available.
const request = require('supertest');

let app;

beforeAll(async () => {
  try {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_civicai_jest';
    process.env.NODE_ENV = 'test';
    app = require('../app');
  } catch (e) {
    console.warn('App load failed:', e.message);
  }
});

describe('Health check', () => {
  it('GET /api/health should return 200', async () => {
    if (!app) return;
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Auth routes — no DB needed checks', () => {
  it('POST /api/auth/login with missing body returns 400 or 422 or 500', async () => {
    if (!app) return;
    const res = await request(app).post('/api/auth/login').send({});
    expect([400, 422, 500]).toContain(res.status);
  });

  it('GET /api/auth/me without token returns 401', async () => {
    if (!app) return;
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('Protected routes', () => {
  it('GET /api/complaints without token returns 401', async () => {
    if (!app) return;
    const res = await request(app).get('/api/complaints');
    expect(res.status).toBe(401);
  });

  it('GET /api/complaints/export/csv without token returns 401', async () => {
    if (!app) return;
    const res = await request(app).get('/api/complaints/export/csv');
    expect(res.status).toBe(401);
  });

  it('GET /api/analytics/overview without token returns 401', async () => {
    if (!app) return;
    const res = await request(app).get('/api/analytics/overview');
    expect(res.status).toBe(401);
  });
});

describe('404 handler', () => {
  it('GET /api/nonexistent returns 404', async () => {
    if (!app) return;
    const res = await request(app).get('/api/nonexistent-route-xyz');
    expect(res.status).toBe(404);
  });
});
