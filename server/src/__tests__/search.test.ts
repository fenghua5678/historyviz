import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
let searchTextId: number;

beforeAll(async () => {
  // Insert known test data for search verification
  const text = await prisma.text.create({
    data: {
      title: '__TEST_SEARCH__ 搜索测试典籍',
      source: '测试出处',
      content: '黄帝者，少典之子，姓公孙，名曰轩辕。',
    },
  });
  searchTextId = text.id;
});

afterAll(async () => {
  await prisma.text.deleteMany({ where: { title: { startsWith: '__TEST_SEARCH__' } } });
  await prisma.$disconnect();
});

describe('Search API', () => {
  it('returns 400 for empty query', async () => {
    const res = await request(app).get('/api/search?q=');
    expect(res.status).toBe(400);
  });

  it('searches by title', async () => {
    const res = await request(app).get('/api/search?q=搜索测试');
    expect(res.status).toBe(200);
    const found = res.body.texts.some((t: { title: string }) => t.title.includes('搜索测试'));
    expect(found).toBe(true);
  });

  it('searches by content', async () => {
    const res = await request(app).get('/api/search?q=轩辕');
    expect(res.status).toBe(200);
    const found = res.body.texts.some((t: { id: number }) => t.id === searchTextId);
    expect(found).toBe(true);
  });

  it('filters by scope', async () => {
    const res = await request(app).get('/api/search?q=测试&scope=persons');
    expect(res.status).toBe(200);
    expect(res.body.texts).toEqual([]);
  });

  it('returns empty arrays for no match', async () => {
    const res = await request(app).get('/api/search?q=ZZZZZZZZZZNOTEXIST');
    expect(res.status).toBe(200);
    expect(res.body.texts).toEqual([]);
    expect(res.body.persons).toEqual([]);
    expect(res.body.events).toEqual([]);
  });
});
