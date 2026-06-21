import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TEST_USER = {
  username: '__test__auth_user',
  email: '__test__@test.com',
  password: 'testpass123',
};

beforeAll(async () => {
  // Clean up any leftover test user from previous runs
  await prisma.user.deleteMany({ where: { username: { startsWith: '__test__' } } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { username: { startsWith: '__test__' } } });
  await prisma.$disconnect();
});

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 + token', async () => {
      const res = await request(app).post('/api/auth/register').send(TEST_USER);
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.username).toBe(TEST_USER.username);
      expect(res.body.user.role).toBe('user');
    });

    it('returns 409 for duplicate username', async () => {
      const res = await request(app).post('/api/auth/register').send(TEST_USER);
      expect(res.status).toBe(409);
    });

    it('returns 400 when required fields missing', async () => {
      const res = await request(app).post('/api/auth/register').send({ username: 'x' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns token with correct password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: TEST_USER.username,
        password: TEST_USER.password,
      });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: TEST_USER.username,
        password: 'wrongpassword',
      });
      expect(res.status).toBe(401);
    });

    it('returns 401 for non-existent user', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: 'nonexistent_user_xyz',
        password: 'pass',
      });
      expect(res.status).toBe(401);
    });
  });
});
