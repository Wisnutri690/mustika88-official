import 'dotenv/config';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import app, { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/config/prisma';
import { createLoginRateLimiter } from '../src/middlewares/rateLimit.middleware';
import { validateRequest } from '../src/middlewares/validate.middleware';
import { errorHandler } from '../src/middlewares/errorHandler';
import { recordAuditLog } from '../src/services/auditLog.service';

function extractCookieMap(setCookieHeader: string[] | string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!setCookieHeader) {
    return cookies;
  }
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  for (const raw of list) {
    const [pair] = raw.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      const name = pair.slice(0, eqIndex).trim();
      const val = pair.slice(eqIndex + 1).trim();
      cookies[name] = decodeURIComponent(val);
    }
  }
  return cookies;
}

function findRawCookie(setCookieHeader: string[] | string | undefined, name: string): string | undefined {
  if (!setCookieHeader) {
    return undefined;
  }
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return list.find((c) => c.startsWith(`${name}=`));
}

describe('Phase 2A — Authentication, JWT Cookie, CSRF, Rate Limit & AuditLog', () => {
  const testPassword = 'TestAdminPass!2026';
  const suffix = Date.now().toString();
  const activeEmail = `auth-test-active-${suffix}@mustika88.test`;
  const inactiveEmail = `auth-test-inactive-${suffix}@mustika88.test`;

  let activeAdminId = '';
  let inactiveAdminId = '';

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash(testPassword, 10);

    const active = await prisma.admin.create({
      data: {
        email: activeEmail,
        name: 'Auth Test Active Admin',
        passwordHash,
        role: 'ADMIN',
        isActive: true,
      },
    });
    activeAdminId = active.id;

    const inactive = await prisma.admin.create({
      data: {
        email: inactiveEmail,
        name: 'Auth Test Inactive Admin',
        passwordHash,
        role: 'ADMIN',
        isActive: false,
      },
    });
    inactiveAdminId = inactive.id;
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actorId: activeAdminId },
          { actorId: inactiveAdminId },
          { entityId: { in: [activeAdminId, inactiveAdminId, `sanitize-${suffix}`] } },
        ],
      },
    });
    await prisma.admin.deleteMany({
      where: { id: { in: [activeAdminId, inactiveAdminId] } },
    });
    await prisma.$disconnect();
  });

  it('issues CSRF token and readable cookie on GET /api/auth/csrf-token', async () => {
    const res = await request(app).get('/api/auth/csrf-token');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.csrfToken).toBe('string');
    expect(res.body.data.csrfToken).toContain('.');

    const cookies = extractCookieMap(res.headers['set-cookie']);
    expect(cookies[env.CSRF_COOKIE_NAME]).toBe(res.body.data.csrfToken);
  });

  it('rejects malformed JSON and invalid login payload with 400', async () => {
    const invalidPayloadRes = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '',
    });
    expect(invalidPayloadRes.status).toBe(400);
    expect(invalidPayloadRes.body.error.code).toBe('VALIDATION_ERROR');

    const malformedJsonRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "broken');
    expect(malformedJsonRes.status).toBe(400);
    expect(malformedJsonRes.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects wrong email, wrong password, and inactive admin with 401', async () => {
    const wrongEmail = await request(app).post('/api/auth/login').send({
      email: `unknown-${suffix}@mustika88.test`,
      password: testPassword,
    });
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body.error.code).toBe('INVALID_CREDENTIALS');

    const wrongPassword = await request(app).post('/api/auth/login').send({
      email: activeEmail,
      password: 'WrongPassword123',
    });
    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');

    const inactiveLogin = await request(app).post('/api/auth/login').send({
      email: inactiveEmail,
      password: testPassword,
    });
    expect(inactiveLogin.status).toBe(401);
    expect(inactiveLogin.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('logs in active admin, sets HttpOnly JWT cookie, does not expose token/hash in JSON, and writes AuditLog', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: activeEmail,
      password: testPassword,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.admin).toEqual({
      id: activeAdminId,
      email: activeEmail,
      name: 'Auth Test Active Admin',
      role: 'ADMIN',
    });
    expect(res.body.data.token).toBeUndefined();
    expect(res.body.data.admin.passwordHash).toBeUndefined();

    const rawAuthCookie = findRawCookie(res.headers['set-cookie'], env.AUTH_COOKIE_NAME);
    expect(rawAuthCookie).toBeDefined();
    expect(rawAuthCookie).toContain('HttpOnly');
    expect(rawAuthCookie).toContain('SameSite=Lax');

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: activeAdminId, action: 'ADMIN_LOGIN' },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit).not.toBeNull();
    expect(audit?.entity).toBe('Admin');
    expect(audit?.entityId).toBe(activeAdminId);
  });

  it('protects GET /api/auth/me against missing, tampered, expired, and inactive-user JWT cookies', async () => {
    const noCookie = await request(app).get('/api/auth/me');
    expect(noCookie.status).toBe(401);

    const tampered = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.AUTH_COOKIE_NAME}=invalid.jwt.token`);
    expect(tampered.status).toBe(401);

    const expiredJwt = jwt.sign({ sub: activeAdminId, role: 'ADMIN' }, env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.AUTH_COOKIE_NAME}=${expiredJwt}`);
    expect(expiredRes.status).toBe(401);

    const inactiveJwt = jwt.sign({ sub: inactiveAdminId, role: 'ADMIN' }, env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });
    const inactiveRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.AUTH_COOKIE_NAME}=${inactiveJwt}`);
    expect(inactiveRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: activeEmail,
      password: testPassword,
    });
    const cookies = extractCookieMap(loginRes.headers['set-cookie']);

    const validRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.AUTH_COOKIE_NAME}=${cookies[env.AUTH_COOKIE_NAME]}`);
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.admin.email).toBe(activeEmail);
  });

  it('enforces authentication and CSRF on all /api/admin/* mutation methods (POST, PUT, PATCH, DELETE)', async () => {
    const unauthAdmin = await request(app).get('/api/admin/non-existent');
    expect(unauthAdmin.status).toBe(401);
    expect(unauthAdmin.body.error.code).toBe('UNAUTHORIZED');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: activeEmail,
      password: testPassword,
    });
    const cookies = extractCookieMap(loginRes.headers['set-cookie']);
    const authCookie = `${env.AUTH_COOKIE_NAME}=${cookies[env.AUTH_COOKIE_NAME]}`;
    const csrfCookie = `${env.CSRF_COOKIE_NAME}=${cookies[env.CSRF_COOKIE_NAME]}`;
    const csrfToken = cookies[env.CSRF_COOKIE_NAME];

    // GET pada /api/admin/* diperbolehkan tanpa CSRF header (sampai ke 404 setelah auth lolos)
    const getAdmin = await request(app).get('/api/admin/non-existent').set('Cookie', authCookie);
    expect(getAdmin.status).toBe(404);

    // Mutasi tanpa CSRF ditolak 403 CSRF_INVALID pada POST, PUT, PATCH, DELETE
    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      const noCsrf = await request(app)[method]('/api/admin/non-existent').set('Cookie', authCookie);
      expect(noCsrf.status).toBe(403);
      expect(noCsrf.body.error.code).toBe('CSRF_INVALID');

      const forgedCsrf = await request(app)
        [method]('/api/admin/non-existent')
        .set('Cookie', [authCookie, `${env.CSRF_COOKIE_NAME}=forged.token`])
        .set('X-CSRF-Token', 'forged.token');
      expect(forgedCsrf.status).toBe(403);
      expect(forgedCsrf.body.error.code).toBe('CSRF_INVALID');

      const validCsrf = await request(app)
        [method]('/api/admin/non-existent')
        .set('Cookie', [authCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken);
      expect(validCsrf.status).toBe(404);
    }
  });

  it('requires CSRF on logout, clears auth cookie, and logs ADMIN_LOGOUT', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: activeEmail,
      password: testPassword,
    });
    const cookies = extractCookieMap(loginRes.headers['set-cookie']);
    const authCookie = `${env.AUTH_COOKIE_NAME}=${cookies[env.AUTH_COOKIE_NAME]}`;
    const csrfCookie = `${env.CSRF_COOKIE_NAME}=${cookies[env.CSRF_COOKIE_NAME]}`;
    const csrfToken = cookies[env.CSRF_COOKIE_NAME];

    const missingCsrfLogout = await request(app).post('/api/auth/logout').set('Cookie', authCookie);
    expect(missingCsrfLogout.status).toBe(403);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [authCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken);

    expect(logoutRes.status).toBe(200);
    const clearedAuth = findRawCookie(logoutRes.headers['set-cookie'], env.AUTH_COOKIE_NAME);
    expect(clearedAuth).toContain(`${env.AUTH_COOKIE_NAME}=;`);

    const audit = await prisma.auditLog.findFirst({
      where: { actorId: activeAdminId, action: 'ADMIN_LOGOUT' },
      orderBy: { createdAt: 'desc' },
    });
    expect(audit).not.toBeNull();
  });

  it('enforces login rate limiting with 429 RATE_LIMIT_EXCEEDED', async () => {
    const isolatedApp = createApp({
      loginLimiter: createLoginRateLimiter(3, 60_000),
    });

    for (let i = 0; i < 3; i++) {
      const attempt = await request(isolatedApp).post('/api/auth/login').send({
        email: activeEmail,
        password: 'wrong-password',
      });
      expect(attempt.status).toBe(401);
    }

    const blocked = await request(isolatedApp).post('/api/auth/login').send({
      email: activeEmail,
      password: testPassword,
    });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('strips sensitive keys when writing AuditLog entries', async () => {
    const entityId = `sanitize-${suffix}`;
    await recordAuditLog(prisma, {
      actorId: activeAdminId,
      actorName: 'Auth Test Active Admin',
      action: 'TEST_SANITIZE',
      entity: 'TestEntity',
      entityId,
      afterData: {
        email: activeEmail,
        password: 'plain-password',
        passwordHash: 'hash',
        token: 'jwt-secret-value',
      },
    });

    const saved = await prisma.auditLog.findFirst({
      where: { entity: 'TestEntity', entityId },
    });
    expect(saved).not.toBeNull();
    expect(saved?.afterData).toEqual({ email: activeEmail });
  });

  it('validates params, query, and body via validateRequest middleware', async () => {
    const miniApp = express();
    miniApp.use(express.json());
    miniApp.post(
      '/items/:id',
      validateRequest({
        params: z.object({ id: z.string().uuid() }),
        query: z.object({ page: z.coerce.number().int().positive() }),
        body: z.object({ name: z.string().min(2) }),
      }),
      (req, res) => {
        res.json({ params: req.params, query: req.query, body: req.body });
      }
    );
    miniApp.use(errorHandler);

    const invalid = await request(miniApp)
      .post('/items/not-a-uuid?page=0')
      .send({ name: 'a' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

    const validId = '11111111-1111-4111-8111-111111111111';
    const valid = await request(miniApp)
      .post(`/items/${validId}?page=2`)
      .send({ name: 'Avanza' });
    expect(valid.status).toBe(200);
    expect(valid.body.query.page).toBe(2);
  });
});
