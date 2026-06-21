# 搜索升级 + 测试覆盖 + 关系图谱优化 设计文档

日期：2026-05-22

## 概述

三个独立模块的并行优化，互不阻塞。

---

## 模块一：全文搜索升级（pg_trgm）

### 现状

[server/src/routes/search.ts](server/src/routes/search.ts) 使用 Prisma `contains`（映射到 PostgreSQL `ILIKE '%keyword%'`），全表扫描，无索引加速。每个请求执行 3-4 次 LIKE 查询，数据增长后延迟线性恶化。

### 方案

PostgreSQL 内置 `pg_trgm` 扩展 + GIN 索引。三元组（trigram）将字符串拆为连续 3 字符片段建立倒排索引，`ILIKE` 查询可走索引加速。

### 步骤

1. 创建迁移：启用 `pg_trgm` 扩展
2. 对搜索目标列建 GIN 索引：
   - `texts.title gin_trgm_ops`
   - `texts.content gin_trgm_ops`
   - `persons.name gin_trgm_ops`
   - `persons.full_name gin_trgm_ops`
   - `persons.description gin_trgm_ops`
   - `events.title gin_trgm_ops`
   - `events.description gin_trgm_ops`
3. 搜索路由逻辑不变（Prisma `contains` 在底层 ILIKE 有 GIN 索引时会自动走索引）
4. 可选增强：`ORDER BY similarity(title, query)` 对标题搜索结果做相似度排序

### 影响范围

- 新增 Prisma migration
- `search.ts` 路由改动极小（仅加相似度排序，可选）

### 向后兼容

路由签名、请求/响应格式不变。前端无需改。

---

## 模块二：测试基础设施

### 现状

项目零测试文件，未安装任何测试框架。

### 方案

**测试框架**：Vitest（和 Vite 共享配置，前端后端都能用）

**测试结构**：

```
server/src/__tests__/
  texts.test.ts       # 典籍 CRUD 集成测试
  search.test.ts      # 全文搜索集成测试
  translate.test.ts   # 翻译路由单元测试（mock DeepSeek API）
  auth.test.ts        # 认证单元测试
  setup.ts            # 测试环境初始化（启动 Prisma、清测试数据）
```

**集成测试**（连真实 PostgreSQL）：
- CRUD 正确性：创建 → 查询 → 更新 → 删除，验证每步状态码和返回数据
- 搜索：插入已知数据 → 搜索 → 验证匹配结果
- 数据库用 `.env.test` 配置独立 test database，避免污染开发数据

**单元测试**（mock）：
- 翻译接口：mock DeepSeek API 调用，验证路由参数校验、错误处理、分段逻辑
- 认证：mock JWT，验证中间件返回正确的 401/403

### 测试数据库

`.env.test`：
```
DATABASE_URL="postgresql://postgres@localhost:5432/historyviz_test?schema=public"
```

测试前 `prisma migrate deploy`（不生成迁移，只应用已有迁移）到测试库。

### 不在范围内

- 前端测试（组件测试、e2e）
- 追求覆盖率指标

### 影响范围

- 新增 `vitest`、`@vitest/coverage-v8` devDependencies
- 新增 `server/src/__tests__/` 目录
- 新增 `server/.env.test`
- 新增 server 的 `test` script

---

## 模块三：关系图谱交互优化

### 现状

[src/components/RelationGraph.tsx](src/components/RelationGraph.tsx)：react-force-graph-2d Canvas 2D 渲染，固定展示全部节点。核心人物连接数极高（如刘邦关联上百人），力导向布局下周围节点挤成一团。缺少按需展开能力。

### 方案

两种视图模式，工具栏切换：

#### 全局模式（默认）

展示全部关系网，但对高连接数节点做聚合：

- 度数 > 阈值（默认 8）的节点标记为"中心节点"
- 中心节点与非中心节点的连线默认隐藏（减少视觉混乱）
- 中心节点视觉增强（更大光晕、粗体标签）
- 点击中心节点 → 展开其所有连线 → 同时提示"切换到聚焦模式"入口

#### 聚焦模式

点击任意节点进入：

- 只展示：该节点（一度）+ 该节点的直接关系人（一度邻居）+ 一度邻居的直接关系人（二度）
- 其他节点和连线全部隐藏
- 顶部面包屑显示当前中心人物名称
- 点击另一个节点可切换中心
- "返回全局"按钮退出聚焦模式

### UI 变更

工具栏新增一个 Toggle Group（和筛选按钮同一行）：

```
[全局] [聚焦]
```

选中聚焦模式时，图谱区域顶部显示面包屑：
```
当前中心：刘邦  →  点击其他节点切换  [返回全局]
```

### 数据流

图谱数据不变（仍从 `AnalysisResult` 获取），两种模式在前端做节点/连线的显示过滤。不新增 API 调用。

### 影响范围

- 仅改动 `RelationGraph.tsx` 一个文件
- 新增 `useMemo` 计算过滤后的 nodes/links
- 不改 API，不改类型定义

---

## 验收标准

### 搜索
- [ ] `EXPLAIN ANALYZE` 确认搜索查询走 GIN 索引
- [ ] 搜索结果与现有 ILIKE 一致
- [ ] 搜索响应时间在 100 条+ 数据下 < 200ms

### 测试
- [ ] `npm test` 可运行全部测试
- [ ] 集成测试覆盖典籍 CRUD 全流程（创建→读取→更新→删除）
- [ ] 搜索集成测试验证关键词匹配正确性
- [ ] 翻译单元测试覆盖参数校验、超时、错误响应

### 关系图谱
- [ ] 全局模式：高连接数节点聚合显示，点击可展开
- [ ] 聚焦模式：选中节点后只显示二度关系
- [ ] 两个模式切换流畅，无白屏
- [ ] 现有筛选、搜索、暗色模式功能不受影响
