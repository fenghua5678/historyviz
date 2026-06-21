import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TEST_TITLE = '__TEST_TEXTS__ 测试典籍 CRUD';
let createdId: number;

afterAll(async () => {
  await prisma.text.deleteMany({ where: { title: { startsWith: '__TEST_TEXTS__' } } });
  await prisma.$disconnect();
});

describe('Texts API', () => {
  describe('GET /api/texts', () => {
    it('returns text list (default no pagination)', async () => {
      const res = await request(app).get('/api/texts');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('texts');
      expect(res.body).toHaveProperty('total');
      expect(Array.isArray(res.body.texts)).toBe(true);
      expect(typeof res.body.total).toBe('number');
      if (res.body.texts.length > 0) {
        expect(res.body.texts[0]).toHaveProperty('id');
        expect(res.body.texts[0]).toHaveProperty('title');
      }
    });

    it('supports pagination params', async () => {
      const res = await request(app).get('/api/texts?page=1&limit=3');
      expect(res.status).toBe(200);
      expect(res.body.texts.length).toBeLessThanOrEqual(3);
      expect(res.body).toHaveProperty('page', 1);
      expect(res.body).toHaveProperty('totalPages');
    });
  });

  describe('POST /api/texts', () => {
    it('creates a new text', async () => {
      const res = await request(app)
        .post('/api/texts')
        .send({ title: TEST_TITLE, source: '测试', content: '测试正文内容' });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe(TEST_TITLE);
      createdId = res.body.id;
    });

    it('returns 400 when required fields missing', async () => {
      const res = await request(app).post('/api/texts').send({ title: 'only title' });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/texts/:id', () => {
    it('returns text detail', async () => {
      const res = await request(app).get(`/api/texts/${createdId}`);
      expect(res.status).toBe(200);
      expect(res.body.title).toBe(TEST_TITLE);
      expect(res.body).toHaveProperty('content');
    });

    it('returns 404 for non-existent id', async () => {
      const res = await request(app).get('/api/texts/999999');
      expect(res.status).toBe(404);
    });

    it('returns 400 for invalid id', async () => {
      const res = await request(app).get('/api/texts/abc');
      expect(res.status).toBe(400);
    });
  });

  describe('PATCH /api/texts/:id', () => {
    it('updates text title', async () => {
      const res = await request(app)
        .patch(`/api/texts/${createdId}`)
        .send({ title: TEST_TITLE + ' (modified)' });
      expect(res.status).toBe(200);
      expect(res.body.title).toBe(TEST_TITLE + ' (modified)');
    });

    it('returns 400 for empty body', async () => {
      const res = await request(app).patch(`/api/texts/${createdId}`).send({});
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/texts/:id', () => {
    it('deletes a text', async () => {
      const res = await request(app).delete(`/api/texts/${createdId}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true });
    });

    it('returns 404 when deleting again', async () => {
      const res = await request(app).delete(`/api/texts/${createdId}`);
      expect(res.status).toBe(404);
    });
  });
});
