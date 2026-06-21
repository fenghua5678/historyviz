import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';

// Mock global fetch so we don't call real DeepSeek API
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

beforeEach(() => {
  mockFetch.mockReset();
});

describe('Translate API', () => {
  it('returns 400 when text is missing', async () => {
    const res = await request(app).post('/api/translate').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Text is required');
  });

  it('returns 400 when text is empty string', async () => {
    const res = await request(app).post('/api/translate').send({ text: '' });
    expect(res.status).toBe(400);
  });

  it('calls LLM and returns translation result', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '黄帝，是少典的儿子，姓公孙，名叫轩辕。' } }],
      }),
    });

    const res = await request(app)
      .post('/api/translate')
      .send({ text: '黄帝者，少典之子，姓公孙，名曰轩辕。' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('result');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    // Verify the fetch body contains the input text
    const fetchBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(fetchBody.messages[1].content).toContain('黄帝');
  });

  it('returns 502 when LLM responds with error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => 'Internal Server Error',
    });

    const res = await request(app)
      .post('/api/translate')
      .send({ text: '测试文本' });

    expect(res.status).toBe(502);
  });

  it('returns 500 on timeout', async () => {
    mockFetch.mockRejectedValueOnce(
      Object.assign(new Error('The operation was aborted'), { name: 'TimeoutError' })
    );

    const res = await request(app)
      .post('/api/translate')
      .send({ text: '测试文本' });

    expect(res.status).toBe(500);
    expect(res.body.error).toContain('超时');
  });

  it('annotate endpoint returns 400 when text is missing', async () => {
    const res = await request(app).post('/api/translate/annotate').send({});
    expect(res.status).toBe(400);
  });
});
