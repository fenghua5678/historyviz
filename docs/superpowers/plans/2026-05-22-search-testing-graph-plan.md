# 搜索升级 + 测试覆盖 + 关系图谱优化 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 全文搜索用 pg_trgm GIN 索引替代全表扫描；建立 API 集成测试+单元测试基础设施；关系图谱增加全局/聚焦双模式

**Architecture:** 三个独立轨道可并行推进。Track A 是数据库迁移+路由微调，Track B 是先重构入口（分离 app 创建和 listen）再写测试，Track C 是纯前端组件改动

**Tech Stack:** PostgreSQL pg_trgm, Vitest + supertest, react-force-graph-2d (已有)

---

## Track A: 全文搜索升级

### Task A1: 创建 pg_trgm 迁移

**Files:**
- Create: `server/prisma/migrations/` 下新迁移目录 + `migration.sql`

- [ ] **Step 1: 创建空迁移**

```bash
cd server && npx prisma migrate dev --name pg_trgm_search --create-only
```

Expected: 生成新迁移目录，`migration.sql` 为空。

- [ ] **Step 2: 编辑 migration.sql**

将生成的 `migration.sql` 内容替换为：

```sql
-- 启用 pg_trgm 扩展（三元组模糊匹配 + GIN 索引加速 LIKE/ILIKE）
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 典籍标题
CREATE INDEX IF NOT EXISTS idx_texts_title_trgm ON texts USING gin (title gin_trgm_ops);

-- 典籍正文（大文本，索引构建时间较长）
CREATE INDEX IF NOT EXISTS idx_texts_content_trgm ON texts USING gin (content gin_trgm_ops);

-- 人物名称
CREATE INDEX IF NOT EXISTS idx_persons_name_trgm ON persons USING gin (name gin_trgm_ops);

-- 人物全名
CREATE INDEX IF NOT EXISTS idx_persons_full_name_trgm ON persons USING gin (full_name gin_trgm_ops);

-- 人物描述
CREATE INDEX IF NOT EXISTS idx_persons_description_trgm ON persons USING gin (description gin_trgm_ops);

-- 事件标题
CREATE INDEX IF NOT EXISTS idx_events_title_trgm ON events USING gin (title gin_trgm_ops);

-- 事件描述
CREATE INDEX IF NOT EXISTS idx_events_description_trgm ON events USING gin (description gin_trgm_ops);
```

**注意**：Prisma 的 `CREATE INDEX` 不支持 `IF NOT EXISTS`，需要直接写 SQL。但 migration.sql 由 Prisma 管理，`IF NOT EXISTS` 确保幂等性。

- [ ] **Step 3: 执行迁移**

```bash
cd server && npx prisma migrate dev
```

Expected: 迁移成功应用。如果 `pg_trgm` 扩展已存在，`CREATE EXTENSION IF NOT EXISTS` 会跳过。

- [ ] **Step 4: 验证索引生效**

```bash
/d/postgres/pgsql/bin/psql -U postgres -d historyviz -c "SELECT indexname, indexdef FROM pg_indexes WHERE tablename IN ('texts', 'persons', 'events') AND indexname LIKE '%trgm%';"
```

Expected: 列出 7 个 GIN 索引。

- [ ] **Step 5: 验证查询走索引**

先确保有数据：
```bash
/d/postgres/pgsql/bin/psql -U postgres -d historyviz -c "EXPLAIN ANALYZE SELECT * FROM texts WHERE title ILIKE '%黄帝%';"
```

Expected: 输出中包含 `Bitmap Index Scan on idx_texts_title_trgm`（不是 `Seq Scan`）。

### Task A2: 搜索路由加相似度排序（可选增强）

**Files:**
- Modify: `server/src/routes/search.ts`

- [ ] **Step 1: 标题搜索改用相似度排序**

在 [search.ts:35-46](server/src/routes/search.ts#L35-L46) 处，标题查询改为原始 SQL（加 `similarity()` 排序）：

将：
```typescript
const textsByTitle = await prisma.text.findMany({
  where: { title: { contains: q } },
  select: { id: true, title: true, source: true, content: true },
  take: 20,
});
```

改为：
```typescript
const textsByTitle = await prisma.$queryRawUnsafe<Array<{ id: number; title: string; source: string | null; content: string }>>(
  `SELECT id, title, source, content FROM texts WHERE title % $1 ORDER BY similarity(title, $1) DESC LIMIT 20`,
  q
);
```

- [ ] **Step 2: 身体搜索也加相似度排序**

在 [search.ts:48-52](server/src/routes/search.ts#L48-L52) 处同样改为 raw query：

```typescript
const textsByContent = await prisma.$queryRawUnsafe<Array<{ id: number; title: string; source: string | null; content: string }>>(
  `SELECT id, title, source, content FROM texts WHERE content % $1 ORDER BY similarity(content, $1) DESC LIMIT 20`,
  q
);
```

**注意**：`%` 运算符是 pg_trgm 提供的相似度匹配，比 ILIKE 更语义化。

- [ ] **Step 3: 验证搜索仍然正常**

启动后端，用 curl 测试：

```bash
curl -s "http://localhost:5194/api/search?q=黄帝" | head -c 200
```

Expected: 返回 JSON 结果，包含 texts/persons/events 数组。

- [ ] **Step 4: Commit**

```bash
cd server && git add prisma/migrations/ src/routes/search.ts && git commit -m "feat: pg_trgm full-text search with GIN indexes and similarity ranking"
```

---

## Track B: 测试基础设施

### Task B1: 分离 Express app 和 server 启动

**Files:**
- Create: `server/src/app.ts`
- Modify: `server/src/index.ts`

**原因**：测试需要导入 Express app 实例但不启动监听。当前 `index.ts` 在模块加载时立即 `app.listen()`。

- [ ] **Step 1: 创建 app.ts**

```typescript
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { textsRouter } from './routes/texts.js';
import { personsRouter } from './routes/persons.js';
import { relationsRouter } from './routes/relations.js';
import { eventsRouter } from './routes/events.js';
import { authRouter } from './routes/auth.js';
import { analyzeRouter } from './routes/analyze.js';
import { annotationsRouter } from './routes/annotations.js';
import { translateRouter } from './routes/translate.js';
import { searchRouter } from './routes/search.js';
import { chatRouter } from './routes/chat.js';
import { forumRouter } from './routes/forum.js';
import { dailyRouter } from './routes/daily.js';
import { optionalAuth } from './middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(optionalAuth);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/texts', textsRouter);
app.use('/api/persons', personsRouter);
app.use('/api/relations', relationsRouter);
app.use('/api/events', eventsRouter);
app.use('/api/analyze', analyzeRouter);
app.use('/api/annotations', annotationsRouter);
app.use('/api/translate', translateRouter);
app.use('/api/search', searchRouter);
app.use('/api/chat', chatRouter);
app.use('/api/forum', forumRouter);
app.use('/api/daily', dailyRouter);

if (isProduction) {
  const clientDir = path.join(__dirname, '..', 'dist-client');
  app.use(express.static(clientDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

export { app };
```

- [ ] **Step 2: 修改 index.ts 为纯启动入口**

```typescript
import dotenv from 'dotenv';
import { app } from './app.js';

dotenv.config();

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

- [ ] **Step 3: 验证启动不受影响**

```bash
cd server && npx tsx src/index.ts
```

Expected: `Server running on http://localhost:5194`，前端功能正常。

- [ ] **Step 4: Commit**

```bash
cd server && git add src/app.ts src/index.ts && git commit -m "refactor: extract Express app from server entry for testability"
```

### Task B2: 安装测试依赖 + 配置

**Files:**
- Modify: `server/package.json`
- Create: `server/vitest.config.ts`
- Create: `server/.env.test`

- [ ] **Step 1: 安装 vitest 和 supertest**

```bash
cd server && npm install -D vitest supertest @types/supertest
```

- [ ] **Step 2: 创建 vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/**/*.test.ts'],
    setupFiles: ['src/__tests__/setup.ts'],
    testTimeout: 30000,
  },
});
```

- [ ] **Step 3: 创建 .env.test**

```
DATABASE_URL="postgresql://postgres@localhost:5432/historyviz_test?schema=public"
JWT_SECRET="test-secret"
OPENAI_API_KEY="sk-test-placeholder"
OPENAI_ENDPOINT="https://api.deepseek.com/v1/chat/completions"
OPENAI_MODEL="deepseek-chat"
```

- [ ] **Step 4: 在 package.json 添加 test script**

在 `server/package.json` 的 `scripts` 中添加：

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Commit**

```bash
cd server && git add package.json package-lock.json vitest.config.ts .env.test && git commit -m "chore: add vitest + supertest for API testing"
```

### Task B3: 创建测试环境 setup

**Files:**
- Create: `server/src/__tests__/setup.ts`

- [ ] **Step 1: 创建测试 setup**

```typescript
import { beforeAll, afterAll } from 'vitest';
import { execSync } from 'child_process';

beforeAll(() => {
  // 确保测试数据库存在且 schema 最新
  // 注意：需要先在 PostgreSQL 中手动创建 historyviz_test 数据库
  // CREATE DATABASE historyviz_test OWNER postgres;
  try {
    execSync('npx prisma migrate deploy', {
      cwd: new URL('..', import.meta.url).pathname + '../../..',
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres@localhost:5432/historyviz_test?schema=public' },
      stdio: 'pipe',
    });
  } catch {
    // 数据库可能还没创建，跳过（测试会处理）
  }
});

afterAll(async () => {
  // 清理测试期间创建的数据
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  await prisma.text.deleteMany({ where: { title: { startsWith: '__TEST__' } } });
  await prisma.user.deleteMany({ where: { username: { startsWith: '__test__' } } });
  await prisma.$disconnect();
});
```

- [ ] **Step 2: 创建测试数据库**

```bash
/d/postgres/pgsql/bin/psql -U postgres -c "CREATE DATABASE historyviz_test OWNER postgres;"
```

Expected: `CREATE DATABASE`（如果已存在会报错，忽略即可）。

- [ ] **Step 3: 同步 schema 到测试库**

```bash
cd server && DATABASE_URL="postgresql://postgres@localhost:5432/historyviz_test?schema=public" npx prisma migrate deploy
```

Expected: 所有迁移应用到测试库。

- [ ] **Step 4: Commit**

```bash
cd server && git add src/__tests__/setup.ts && git commit -m "test: add test setup with database lifecycle management"
```

### Task B4: 典籍 CRUD 集成测试

**Files:**
- Create: `server/src/__tests__/texts.test.ts`

- [ ] **Step 1: 写测试**

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TEST_TITLE = '__TEST__ 测试典籍 CRUD';
let createdId: number;

afterAll(async () => {
  // 清理
  await prisma.text.deleteMany({ where: { title: { startsWith: '__TEST__' } } });
  await prisma.$disconnect();
});

describe('Texts API', () => {
  // GET /api/texts
  describe('GET /api/texts', () => {
    it('返回典籍列表（默认不分页）', async () => {
      const res = await request(app).get('/api/texts');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('texts');
      expect(res.body).toHaveProperty('total');
      expect(Array.isArray(res.body.texts)).toBe(true);
      expect(res.body.total).toBeGreaterThan(0);
      expect(res.body.texts[0]).toHaveProperty('id');
      expect(res.body.texts[0]).toHaveProperty('title');
    });

    it('支持分页参数', async () => {
      const res = await request(app).get('/api/texts?page=1&limit=3');
      expect(res.status).toBe(200);
      expect(res.body.texts.length).toBeLessThanOrEqual(3);
      expect(res.body).toHaveProperty('page', 1);
      expect(res.body).toHaveProperty('totalPages');
    });
  });

  // POST /api/texts
  describe('POST /api/texts', () => {
    it('创建新典籍', async () => {
      const res = await request(app)
        .post('/api/texts')
        .send({ title: TEST_TITLE, source: '测试', content: '测试正文内容' });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe(TEST_TITLE);
      createdId = res.body.id;
    });

    it('缺少必填字段返回 400', async () => {
      const res = await request(app).post('/api/texts').send({ title: '只有标题' });
      expect(res.status).toBe(400);
    });
  });

  // GET /api/texts/:id
  describe('GET /api/texts/:id', () => {
    it('返回典籍详情', async () => {
      const res = await request(app).get(`/api/texts/${createdId}`);
      expect(res.status).toBe(200);
      expect(res.body.title).toBe(TEST_TITLE);
      expect(res.body).toHaveProperty('content');
    });

    it('不存在的 id 返回 404', async () => {
      const res = await request(app).get('/api/texts/999999');
      expect(res.status).toBe(404);
    });

    it('非法 id 返回 400', async () => {
      const res = await request(app).get('/api/texts/abc');
      expect(res.status).toBe(400);
    });
  });

  // PATCH /api/texts/:id
  describe('PATCH /api/texts/:id', () => {
    it('更新典籍标题', async () => {
      const res = await request(app)
        .patch(`/api/texts/${createdId}`)
        .send({ title: TEST_TITLE + '（已修改）' });
      expect(res.status).toBe(200);
      expect(res.body.title).toBe(TEST_TITLE + '（已修改）');
    });

    it('空 body 返回 400', async () => {
      const res = await request(app).patch(`/api/texts/${createdId}`).send({});
      expect(res.status).toBe(400);
    });
  });

  // DELETE /api/texts/:id
  describe('DELETE /api/texts/:id', () => {
    it('删除典籍', async () => {
      const res = await request(app).delete(`/api/texts/${createdId}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ success: true });
    });

    it('重复删除返回 404', async () => {
      const res = await request(app).delete(`/api/texts/${createdId}`);
      expect(res.status).toBe(404);
    });
  });
});
```

- [ ] **Step 2: 运行测试**

```bash
cd server && npx vitest run src/__tests__/texts.test.ts
```

Expected: 全部 10 个测试 PASS。

- [ ] **Step 3: Commit**

```bash
cd server && git add src/__tests__/texts.test.ts && git commit -m "test: add texts CRUD integration tests"
```

### Task B5: 搜索集成测试

**Files:**
- Create: `server/src/__tests__/search.test.ts`

- [ ] **Step 1: 写测试**

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
let searchTextId: number;

beforeAll(async () => {
  // 插入一条已知数据的典籍用于搜索验证
  const text = await prisma.text.create({
    data: {
      title: '__TEST__ 搜索测试史记',
      source: '测试出处',
      content: '黄帝者，少典之子，姓公孙，名曰轩辕。',
    },
  });
  searchTextId = text.id;
});

afterAll(async () => {
  await prisma.text.deleteMany({ where: { title: { startsWith: '__TEST__' } } });
  await prisma.$disconnect();
});

describe('Search API', () => {
  it('空关键词返回 400', async () => {
    const res = await request(app).get('/api/search?q=');
    expect(res.status).toBe(400);
  });

  it('按标题搜索', async () => {
    const res = await request(app).get('/api/search?q=搜索测试');
    expect(res.status).toBe(200);
    expect(res.body.texts.some((t: { title: string }) => t.title.includes('搜索测试'))).toBe(true);
  });

  it('按正文搜索', async () => {
    const res = await request(app).get('/api/search?q=轩辕');
    expect(res.status).toBe(200);
    expect(res.body.texts.some((t: { id: number }) => t.id === searchTextId)).toBe(true);
  });

  it('按 scope 过滤', async () => {
    const res = await request(app).get('/api/search?q=测试&scope=persons');
    expect(res.status).toBe(200);
    expect(res.body.texts).toEqual([]);
  });

  it('无匹配结果返回空数组', async () => {
    const res = await request(app).get('/api/search?q=ZZZZZZZZZZNOTEXIST');
    expect(res.status).toBe(200);
    expect(res.body.texts).toEqual([]);
    expect(res.body.persons).toEqual([]);
    expect(res.body.events).toEqual([]);
  });
});
```

- [ ] **Step 2: 运行测试**

```bash
cd server && npx vitest run src/__tests__/search.test.ts
```

Expected: 5 个测试 PASS。

- [ ] **Step 3: Commit**

```bash
cd server && git add src/__tests__/search.test.ts && git commit -m "test: add search integration tests"
```

### Task B6: 翻译路由单元测试（mock DeepSeek API）

**Files:**
- Create: `server/src/__tests__/translate.test.ts`

- [ ] **Step 1: 写测试**

```typescript
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

beforeEach(() => {
  mockFetch.mockReset();
});

describe('Translate API', () => {
  it('缺少 text 参数返回 400', async () => {
    const res = await request(app).post('/api/translate').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Text is required');
  });

  it('text 为空字符串返回 400', async () => {
    const res = await request(app).post('/api/translate').send({ text: '' });
    expect(res.status).toBe(400);
  });

  it('正常翻译调用 LLM 并返回结果', async () => {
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
    const fetchBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(fetchBody.messages[1].content).toContain('黄帝');
  });

  it('LLM 返回错误时返回 502', async () => {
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

  it('请求超时返回 500', async () => {
    mockFetch.mockRejectedValueOnce(Object.assign(new Error('The operation was aborted'), { name: 'TimeoutError' }));

    const res = await request(app)
      .post('/api/translate')
      .send({ text: '测试文本' });

    expect(res.status).toBe(500);
    expect(res.body.error).toContain('超时');
  });

  it('注释端点缺少 text 返回 400', async () => {
    const res = await request(app).post('/api/translate/annotate').send({});
    expect(res.status).toBe(400);
  });
});
```

- [ ] **Step 2: 运行测试**

```bash
cd server && npx vitest run src/__tests__/translate.test.ts
```

Expected: 6 个测试 PASS。

- [ ] **Step 3: Commit**

```bash
cd server && git add src/__tests__/translate.test.ts && git commit -m "test: add translate route unit tests with mocked LLM"
```

### Task B7: 认证路由单元测试

**Files:**
- Create: `server/src/__tests__/auth.test.ts`

- [ ] **Step 1: 写测试**

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const TEST_USER = { username: '__test__auth_user', email: '__test__@test.com', password: 'testpass123' };

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { username: { startsWith: '__test__' } } });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { username: { startsWith: '__test__' } } });
  await prisma.$disconnect();
});

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('注册新用户返回 201 + token', async () => {
      const res = await request(app).post('/api/auth/register').send(TEST_USER);
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.username).toBe(TEST_USER.username);
      expect(res.body.user.role).toBe('user');
    });

    it('重复用户名返回 409', async () => {
      const res = await request(app).post('/api/auth/register').send(TEST_USER);
      expect(res.status).toBe(409);
    });

    it('缺少必填字段返回 400', async () => {
      const res = await request(app).post('/api/auth/register').send({ username: 'x' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('正确密码登录返回 token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: TEST_USER.username,
        password: TEST_USER.password,
      });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    it('错误密码返回 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: TEST_USER.username,
        password: 'wrongpassword',
      });
      expect(res.status).toBe(401);
    });

    it('不存在的用户返回 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        username: 'nonexistent_user_xyz',
        password: 'pass',
      });
      expect(res.status).toBe(401);
    });
  });
});
```

- [ ] **Step 2: 运行测试**

```bash
cd server && npx vitest run src/__tests__/auth.test.ts
```

Expected: 6 个测试 PASS。

- [ ] **Step 3: Commit**

```bash
cd server && git add src/__tests__/auth.test.ts && git commit -m "test: add auth route tests (register + login)"
```

### Task B8: 最终验证全部测试

- [ ] **Step 1: 运行全部测试**

```bash
cd server && npx vitest run
```

Expected: 全部 ~27 个测试 PASS，无失败。

- [ ] **Step 2: 添加 test script 到根 package.json（可选，方便一键跑）**

在根 `package.json` 的 `scripts` 中：
```json
"test": "cd server && npm test"
```

---

## Track C: 关系图谱交互优化

### Task C1: 增加双模式切换 + 度聚合 + 二度关系

**Files:**
- Modify: `src/components/RelationGraph.tsx`

这是一个大改动，拆为几个 commit。

- [ ] **Step 1: 添加类型定义和常量**

在 `RelationGraph.tsx` 顶部的常量定义区（`GROUP_CFG` 之后）添加：

```typescript
const DEGREE_AGGREGATION_THRESHOLD = 8; // 超过此度数触发聚合
type ViewMode = 'global' | 'focus';
```

- [ ] **Step 2: 添加模式状态**

在组件 `useState` 区域（大约第 52 行后）添加：

```typescript
const [viewMode, setViewMode] = useState<ViewMode>('global');
const [focusCenter, setFocusCenter] = useState<string | null>(null); // 聚焦模式中心节点 id
const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set()); // 全局模式已展开的聚合节点
```

- [ ] **Step 3: 修改 graphData useMemo 支持双模式过滤**

替换现有的 `graphData` useMemo（第 65-93 行）：

```typescript
const graphData = useMemo(() => {
  // 1. 关系类型筛选
  const filtered = activeFilter === 'all'
    ? data.relations
    : data.relations.filter((r) => r.type === activeFilter);

  // 2. 计算度数
  const degMap = new Map<string, number>();
  for (const r of data.relations) {
    degMap.set(r.from, (degMap.get(r.from) || 0) + 1);
    degMap.set(r.to, (degMap.get(r.to) || 0) + 1);
  }

  const allNodes = data.people.map((p) => ({
    id: p.id,
    name: p.name,
    title: p.title,
    fullName: p.fullName,
    group: p.group,
    description: p.description,
    degree: degMap.get(p.id) || 0,
    isHub: (degMap.get(p.id) || 0) > DEGREE_AGGREGATION_THRESHOLD,
  }));

  // 3. 聚焦模式：只展示二度关系
  if (viewMode === 'focus' && focusCenter) {
    const oneDegreeIds = new Set<string>();
    oneDegreeIds.add(focusCenter);
    const oneDegreeLinks: typeof filtered = [];

    for (const r of filtered) {
      if (r.from === focusCenter || r.to === focusCenter) {
        oneDegreeIds.add(r.from);
        oneDegreeIds.add(r.to);
        oneDegreeLinks.push(r);
      }
    }

    // 二度关系：一度邻居之间的关系 + 一度邻居与其他节点的关系
    const secondDegreeLinks = filtered.filter((r) => {
      if (oneDegreeLinks.includes(r)) return false;
      return oneDegreeIds.has(r.from) || oneDegreeIds.has(r.to);
    });

    const secondDegreeIds = new Set<string>();
    for (const r of secondDegreeLinks) {
      secondDegreeIds.add(r.from);
      secondDegreeIds.add(r.to);
    }

    const visibleIds = new Set([...oneDegreeIds, ...secondDegreeIds]);
    const visibleNodes = allNodes.filter((n) => visibleIds.has(n.id));
    const visibleLinks = [...oneDegreeLinks, ...secondDegreeLinks];

    return { nodes: visibleNodes, links: visibleLinks };
  }

  // 4. 全局模式：聚合高连接数节点
  const expandedSet = expandedNodes;
  const hiddenLinks = new Set<string>();
  for (const r of filtered) {
    const fromHub = allNodes.find((n) => n.id === r.from)?.isHub;
    const toHub = allNodes.find((n) => n.id === r.to)?.isHub;
    // 如果两端都是未展开的 hub，隐藏连线
    if (fromHub && !expandedSet.has(r.from) && toHub && !expandedSet.has(r.to)) {
      hiddenLinks.add(`${r.from}-${r.to}-${r.type}`);
    } else if (fromHub && !expandedSet.has(r.from) && !toHub) {
      hiddenLinks.add(`${r.from}-${r.to}-${r.type}`);
    } else if (toHub && !expandedSet.has(r.to) && !fromHub) {
      hiddenLinks.add(`${r.from}-${r.to}-${r.type}`);
    }
  }

  const visibleLinks = filtered.filter(
    (r) => !hiddenLinks.has(`${r.from}-${r.to}-${r.type}`)
  );

  return {
    nodes: allNodes,
    links: visibleLinks,
  };
}, [data, activeFilter, viewMode, focusCenter, expandedNodes]);
```

- [ ] **Step 4: 修改节点渲染——为聚合节点增加视觉标记**

在 `nodeCanvasObject` 函数（第 125 行）中，绘制节点名字后添加聚合标记：

在 `ctx.fillText(label, node.x, node.y + r + 3);` 之后，添加：

```typescript
// 聚合节点标记
if (node.isHub && !expandedNodes.has(node.id) && viewMode === 'global') {
  const hiddenCount = node.degree - graphData.links.filter(
    (l: AnyLink) => (l.source.id || l.source) === node.id || (l.target.id || l.target) === node.id
  ).length;
  if (hiddenCount > 0) {
    const badgeR = 12;
    ctx.beginPath();
    ctx.arc(node.x + r, node.y - r, badgeR, 0, 2 * Math.PI);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${hiddenCount}`, node.x + r, node.y - r);
  }
}
```

- [ ] **Step 5: 修改节点点击事件——全局模式展开聚合，聚焦模式切换中心**

替换现有的 `onNodeClick`（第 238-241 行）：

```typescript
const onNodeClick = useCallback((node: AnyNode) => {
  if (viewMode === 'global') {
    // 点击聚合节点 → 展开/收起
    if (node.isHub) {
      setExpandedNodes((prev) => {
        const next = new Set(prev);
        if (next.has(node.id)) {
          next.delete(node.id);
        } else {
          next.add(node.id);
        }
        return next;
      });
    }
    setSelectedId((prev) => (prev === node.id ? null : node.id));
    onSelectPerson?.(node.id);
  } else {
    // 聚焦模式：切换中心节点
    setFocusCenter(node.id);
    setSelectedId(node.id);
    onSelectPerson?.(node.id);
  }
}, [viewMode, onSelectPerson]);
```

- [ ] **Step 6: 添加模式切换 UI**

在工具栏中，`{stats.relations} 关系` Badge 之后（第 292 行附近），`</div>` 闭合前，添加模式切换：

```tsx
<div className="flex items-center gap-1 ml-2">
  <button
    onClick={() => { setViewMode('global'); setFocusCenter(null); }}
    className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
      viewMode === 'global'
        ? isDarkMode ? 'text-amber-200 bg-amber-950/40 border border-amber-500/30' : 'text-amber-800 bg-amber-100 border border-amber-400'
        : isDarkMode ? 'text-gray-500 border border-transparent hover:text-gray-300' : 'text-gray-500 border border-transparent hover:text-gray-700'
    }`}
  >
    全局
  </button>
  <button
    onClick={() => { setViewMode('focus'); setExpandedNodes(new Set()); }}
    className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
      viewMode === 'focus'
        ? isDarkMode ? 'text-amber-200 bg-amber-950/40 border border-amber-500/30' : 'text-amber-800 bg-amber-100 border border-amber-400'
        : isDarkMode ? 'text-gray-500 border border-transparent hover:text-gray-300' : 'text-gray-500 border border-transparent hover:text-gray-700'
    }`}
  >
    聚焦
  </button>
</div>
```

- [ ] **Step 7: 聚焦模式面包屑**

在搜索框下方、筛选按钮上方（第 305 行之后），添加面包屑：

```tsx
{viewMode === 'focus' && focusCenter && (
  <div className={`flex items-center gap-2 text-[11px] ${isDarkMode ? 'text-amber-400/80' : 'text-amber-700'}`}>
    <span>当前中心：</span>
    <span className="font-semibold">
      {data.people.find((p) => p.id === focusCenter)?.title || data.people.find((p) => p.id === focusCenter)?.name || focusCenter}
    </span>
    <span className={isDarkMode ? 'text-gray-600' : 'text-gray-400'}>— 点击其他节点切换中心</span>
    <button
      onClick={() => { setViewMode('global'); setFocusCenter(null); }}
      className={`ml-2 px-2 py-0.5 rounded text-[10px] ${isDarkMode ? 'text-gray-400 hover:text-gray-200 bg-[#1a1a2e]' : 'text-gray-500 hover:text-gray-800 bg-gray-100'}`}
    >
      返回全局
    </button>
  </div>
)}
```

- [ ] **Step 8: 选中人物卡片增加聚焦入口**

在选中人物卡片（第 376 行附近）的描述文字之后，`</div>` 之前，添加：

```tsx
{viewMode === 'global' && (
  <button
    className={`mt-2 text-[10px] px-2 py-0.5 rounded pointer-events-auto ${isDarkMode ? 'text-amber-400 bg-amber-950/30 hover:bg-amber-950/50' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'}`}
    onClick={() => { setViewMode('focus'); setFocusCenter(activePerson.id); }}
  >
    以此为起点查看关系 →
  </button>
)}
```

- [ ] **Step 9: 验证图谱功能**

启动前端 + 后端，打开任意典籍详情页的关系图谱 tab：

1. 全局模式：高连接数节点旁边显示红色 `+N` 标记，点击展开/收起
2. 聚焦模式：点击节点后只显示二度关系，面包屑显示当前中心人物
3. 模式切换流畅
4. 现有功能（筛选、搜索、暗色模式、缩放拖拽）正常

- [ ] **Step 10: Commit**

```bash
git add src/components/RelationGraph.tsx && git commit -m "feat: add global/focus dual-mode with degree aggregation for relation graph"
```

---

## 最终验证

- [ ] **Step 1: 运行全部测试**

```bash
cd server && npx vitest run
```

- [ ] **Step 2: TypeScript 类型检查**

```bash
npx tsc --noEmit           # 前端
cd server && npx tsc --noEmit  # 后端
```

- [ ] **Step 3: 全栈验证**

按启动顺序启动 PostgreSQL → 后端 → 前端，确认：
- 搜索正常返回结果
- 典籍 CRUD 正常
- 关系图谱新模式正常工作
