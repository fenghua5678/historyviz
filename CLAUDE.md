# HistoryViz — 古籍可视化阅读平台

让中国古代经典典籍变得人人可读。降低大众阅读门槛，让前贤遗藏不被遗忘。

## 启动顺序（必须按顺序来）

```bash
# 1. 启动 PostgreSQL（本地安装在 D:/postgres/）
/d/postgres/pgsql/bin/pg_ctl start -D /d/postgres/data -l /d/postgres/log.txt

# 2. 确认数据库就绪
/d/postgres/pgsql/bin/pg_isready -p 5432

# 3. 启动后端（端口 5194，watch 模式自动重启）
cd server && npx tsx watch src/index.ts

# 4. 启动前端（端口 5193，开发模式）
cd . && npx vite --host --port 5193
```

**生产模式**（隧道访问更快，只需一个进程）：
```bash
# 1. 构建前端（输出到 server/dist-client/）
npm run build    # 即 npx vite build

# 2. 生产模式启动后端（自动托管前端静态文件）
cd server && NODE_ENV=production npx tsx src/index.ts
# 访问 http://localhost:5194 即可，无需单独启动 vite
```

**常见故障**：前端看不到数据 → 先检查 PostgreSQL 是否在运行。后端连不上数据库也会静默失败。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vite 7 + React 19 + TypeScript 5.9 |
| UI | Tailwind CSS 3 + Radix UI + shadcn/ui |
| 可视化 | react-force-graph-2d（Canvas 2D + d3-force） |
| 后端 | Express 5 + Prisma 6 |
| 数据库 | PostgreSQL 15（本地 `D:/postgres/`） |
| AI | DeepSeek API（`server/.env` 配置） |
| 文件解析 | mammoth（.docx） |

## 目录结构

```
d:\history\
├── src/                    # 前端
│   ├── pages/
│   │   ├── TextListPage    # 典籍列表（三级折叠分组、按出处分组、批量上传）
│   │   ├── TextDetailPage  # 典籍详情（左原文 | 右四 tab：翻译/时间线/关系图/世系图）
│   │   ├── PersonListPage  # 人物列表
│   │   ├── PersonDetailPage# 人物详情
│   │   ├── LoginPage       # 登录
│   │   ├── SearchResultsPage # 全文搜索结果页 /search?q=keyword
│   │   ├── ComparePage     # 多文本对比 /compare?left=id1&right=id2
│   │   ├── CharacterStudyPage # 生僻字学习 /study（闪卡+列表模式）
│   │   └── Home            # 首页（模板，未使用）
│   ├── components/
│   │   ├── TextPanel       # 原文面板（划词翻译、AI分析）— 未引用
│   │   ├── TimelineView    # 事件时间线
│   │   ├── RelationGraph   # 关系图谱（react-force-graph-2d + Canvas 2D）
│   │   ├── GenealogyTree   # 世系图（SVG 树形图 + d3-zoom）
│   │   ├── SearchBar       # 导航栏搜索框（Ctrl+K 唤起，cmdk 下拉）
│   │   ├── ContinueReading # 继续阅读卡片
│   │   ├── CharacterCard   # 生僻字闪卡
│   │   ├── ThemeToggle     # 暗色/亮色模式切换
│   │   ├── ErrorBoundary   # 错误边界（捕获组件崩溃）
│   │   └── ui/             # shadcn/ui 组件库
│   ├── hooks/
│   │   ├── useReadingProgress.ts  # 阅读进度（localStorage）
│   │   ├── useCharacterBank.ts    # 生僻字库（localStorage + 常见字过滤）
│   │   ├── useAutoTranslate.ts    # 自动翻译+注释+缓存
│   │   └── useScrollSync.ts       # 双面板滚动同步
│   ├── components/
│   │   ├── ChatBubble.tsx         # AI 对话悬浮按钮
│   │   ├── ChatPanel.tsx          # AI 对话面板（SSE 流式、文件上传）
│   │   ├── Logo.tsx               # 典籍重光 Logo（马山正行书体）
│   │   └── ...
│   ├── lib/
│   │   ├── api.ts          # 前端 API 封装（全部 15 个端点）
│   │   ├── translator.ts   # 规则翻译（词典+句式）
│   │   ├── llmClient.ts    # LLM 调用客户端
│   │   └── analyzer.ts     # 规则分析
│   └── types/index.ts      # 前端类型定义（含 SearchResults）
├── server/                 # 后端
│   ├── src/
│   │   ├── app.ts          # Express 应用（导出供测试用）
│   │   ├── index.ts        # 启动入口（仅 dotenv + listen）
│   │   ├── routes/
│   │   │   ├── texts.ts    # 典籍 CRUD
│   │   │   ├── persons.ts  # 人物
│   │   │   ├── relations.ts# 关系
│   │   │   ├── events.ts   # 事件
│   │   │   ├── analyze.ts  # AI 分析（SSE 流式）
│   │   │   ├── translate.ts# AI 翻译 + 生僻字注释（严格 prompt）
│   │   │   ├── search.ts   # 全文搜索（pg_trgm + similarity 排序）
│   │   │   ├── auth.ts     # 认证
│   │   │   └── annotations.ts # 批注
│   │   ├── __tests__/      # API 测试（vitest + supertest）
│   │   │   ├── setup.ts    # 测试环境初始化
│   │   │   ├── texts.test.ts    # 典籍 CRUD 集成测试
│   │   │   ├── search.test.ts   # 搜索集成测试
│   │   │   ├── translate.test.ts # 翻译单元测试（mock LLM）
│   │   │   └── auth.test.ts     # 认证集成测试
│   │   ├── lib/
│   │   │   ├── prisma.ts   # Prisma 客户端
│   │   │   └── analyzer.ts # 规则分析器
│   │   └── middleware/
│   │       └── auth.ts     # JWT 认证中间件
│   ├── scripts/
│   │   ├── batch-llm-analyze.ts  # 批量 LLM 分析
│   │   ├── import-shiji.ts       # 史记批量导入（130 篇全本）
│   │   ├── seed-classics.ts      # 论语+道德经全文种子
│   │   ├── seed-classics-2~5.ts  # 经典补全（20篇论语+81章道德经）
│   │   ├── import-tables.ts      # 史记十表导入
│   │   ├── seed-more-classics.ts # 大学/中庸/孟子/庄子种子
│   │   ├── import-full-classics.ts # 孟子/庄子全文 raw URL 导入
│   │   └── fix-translations.ts   # 清除截断翻译缓存
│   └── prisma/
│       ├── schema.prisma   # 数据模型（7 张表）
│       ├── seed.ts         # 种子数据（五帝本纪）
│       ├── seed-more.ts    # 补充种子（6 部典籍，已存在则跳过）
│       └── migrations/     # 已执行 3 次迁移（含 pg_trgm 搜索索引）
└── server/.env             # 环境变量（API Key、数据库连接）
```

## 数据模型

```
User ──1:N── Annotation ──N:1── Text
Text ──M:N── Person（通过 PersonOnText 关联表）
Text ──1:N── Relation（fromId → Person, toId → Person）
Text ──1:N── Event（含 relatedPeople 字符串数组）
```

10 张表：`users`(含 role 字段), `texts`, `persons`, `person_on_text`, `relations`, `events`, `annotations`, `translations`, `forum_categories`, `forum_posts`, `forum_replies`

**认证模型**：
- `optionalAuth` 中间件全局注册，有 token 就解析用户，没有就放行
- `authenticate` 中间件用于必须登录的路由（返回 401）
- User.role: `user` | `admin`，管理员可删除任意论坛帖子

## API 端点

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/texts?all=true | 典籍全列表（默认不分页，兼容旧版） |
| GET | /api/texts?page=&limit= | 典籍分页列表 |
| GET | /api/texts/:id | 典籍详情（含原文） |
| GET | /api/texts/:id/analysis | 典籍分析（人物+关系+事件） |
| POST | /api/texts | 创建典籍 |
| PATCH | /api/texts/:id | 更新典籍标题/出处 |
| DELETE | /api/texts/:id | 删除典籍（级联删除关联数据） |
| GET | /api/persons | 人物列表 |
| GET | /api/persons/:id | 人物详情（含关系） |
| GET | /api/relations | 关系查询（支持 textId/type 过滤） |
| GET | /api/events | 事件查询（支持 textId/category 过滤） |
| GET | /api/search?q=&scope= | 全文搜索典籍/人物/事件（pg_trgm GIN 索引 + similarity 排序 + ILIKE 回退） |
| GET | /api/daily | 每日一句（随机典籍摘录+AI 解读，日缓存） |
| POST | /api/analyze/rules | 规则分析 |
| POST | /api/analyze | AI 分析（非流式） |
| POST | /api/analyze/stream | AI 分析（SSE 流式，支持分段+进度） |
| POST | /api/analyze/guide | 逐章导读（AI 生成白话解读） |
| POST | /api/chat/stream | AI 对话（SSE 流式，支持图片+文档） |
| POST | /api/translate | AI 翻译（60s 超时，只输出纯译文） |
| POST | /api/translate/annotate | 字词注释（生僻字拼音+释义） |
| GET/POST | /api/annotations | 批注（POST 需 JWT 认证） |
| POST | /api/auth/login | 登录（返回 JWT 含 role） |
| POST | /api/auth/register | 注册 |
| POST | /api/forum/posts/:id/like | 点赞 |
| DELETE | /api/forum/posts/:id/like | 取消点赞 |
| DELETE | /api/forum/posts/:id | 删帖（需登录，仅本人或管理员） |
| DELETE | /api/forum/replies/:id | 删回复（需登录，仅本人或管理员） |

## 环境变量（server/.env）

```env
DATABASE_URL="postgresql://postgres@localhost:5432/historyviz?schema=public"
JWT_SECRET="historyviz-dev-secret-change-in-production"
OPENAI_API_KEY="sk-..."              # DeepSeek API Key
OPENAI_ENDPOINT="https://api.deepseek.com/v1/chat/completions"
OPENAI_MODEL="deepseek-chat"
PORT=5194
```

**重要**：OPENAI_ENDPOINT 和 OPENAI_MODEL 优先级高于前端传入的值。改模型只改这里，不用动前端。

## 当前功能状态（2026-05-29）

### 已完成
- 全栈架构：Express + Prisma + PostgreSQL 后端，React 前端通过 REST API 通信
- **竹石清韵 UI 设计系统**：竹青/墨色/宣纸白/石灰色配色，衬线正文 + 无衬线 UI，全局 1.25x 间距
- **品牌**：定名"典籍重光"，Logo 用马山正行书体，竹青渐变方块 + "典籍·重光"四字
- **暗色模式**：导航栏月亮/太阳切换，`.dark` CSS 变量覆盖项目自定义颜色
- **错误边界**：ErrorBoundary 包裹所有路由，组件崩溃时显示友好提示+刷新按钮
- **骨架屏**：TextList/TextDetail/PersonList/PersonDetail 4 个页面加载态
- **代码分包**：React.lazy + Suspense，每页独立 chunk，首页仅 4KB
- **页面过渡**：fade-in 动画（`page-enter`），顶部 bamboo 进度条（`loading-bar`）
- **字体优化**：思源宋体（Noto Serif SC）用于正文，马山正行书用于 Logo
- 典籍管理：三级折叠分组列表、单篇新增、批量上传、编辑、删除、翻译全部、一键分析
- **史记全文**：`import-shiji.ts` 从 GitHub 导入 130 篇全本（本纪12+表10+书8+世家30+列传70）
- **经典导入**：论语20篇、道德经81章、大学6篇、中庸31篇、孟子13篇、庄子4篇
- 典籍详情页：左原文 | 可拖拽分割条 | 右 tab 自适应（历史类5tab / 经典类2tab）
- **逐章导读**：AI 生成白话解读，含核心思想+关键概念+历史背景
- **主题标签**：经典类原文上方显示主题 pill（仁/义/礼/智/信/孝/学/政等）
- **背诵模式**：原文模糊遮盖，点击/悬停显示，辅助记忆
- **竖排阅读**：CSS `writing-mode: vertical-rl`，传统古籍排版切换
- **全文搜索**：导航栏 Ctrl+K 唤起，后端 ILIKE 多字段搜索，关键词高亮+自动滚动定位
- **继续阅读**：localStorage 记录位置，首页显示最近 3 条，详情页提示跳转
- **多文本对比**：双面板 /compare 页面，段落编号+悬停高亮+滚动同步
- **生僻字学习**：/study 闪卡+列表模式，一键收录、常见字过滤
- **世系图**：纯 SVG 树形图（d3-zoom），筛选父子/禅让/兄弟关系
- **AI 聊天**：右下角悬浮 ChatPanel，SSE 流式对话，上下文感知（典籍详情页自动注入原文），支持图片/文档上传
- **人物关系中文名**：后端 relations API 附带 `otherName` 字段
- AI 翻译：页面打开自动翻译（5 段并发流式）+ 批量分段翻译（长文本自动拆段）
- **翻译缓存**：PostgreSQL `translations` 表，二次打开秒加载
- **批量分析**：Hero 区「一键分析」按钮 + LLM 批量分析脚本（重试/分段容错/外键校验）
- **关系图谱 v2**：react-force-graph-2d（Canvas 2D + d3-force + d3-zoom），**全局/聚焦双模式**
  - 全局模式：高连接数节点（>8 度）聚合折叠，红色 +N 标记，点击展开/收起隐藏关系线
  - 聚焦模式：点击节点只展示二度关系网，面包屑导航，可切换中心或返回全局
- **首页**：统计卡片、今日随机推荐、继续阅读、快捷入口
- **论坛**：5 个分类（史记讨论/经典解读/学习交流/资源分享/水榭茶馆），发帖/回复/点赞(可取消)/分享/文件上传
- **论坛权限**：JWT optionalAuth 全局注册，删帖/删回复需登录，管理员可删任意、用户仅可删自己的
- **论坛图片**：上传图片存为相对路径，隧道域名变化不影响已有图片
- **论坛 UX**：AlertDialog 确认弹窗、骨架屏加载、内联表单校验、Ctrl+Enter 快捷提交、点赞红心动画
- **搜索增强**：面板淡入+缩放过渡动画、方向键键盘导航、最少 2 字符触发搜索
- **错误边界增强**：新增"返回首页"按钮，避免无限刷新循环
- **标签页过渡**：详情页 5 个 tab 切换淡入动画
- **内网穿透**：Cloudflare Tunnel 公网访问（`cloudflared tunnel --url`）
- **Vite 配置**：`allowedHosts: ['.trycloudflare.com']` 允许隧道域名
- JWT 认证（User.role 支持 admin/user）、数据库种子
- **生产构建**：`vite build` → `server/dist-client/`，Express 生产模式托管静态文件+SPA fallback
- **典籍列表分页**：`GET /api/texts?page=&limit=` 支持分页，`?all=true` 全量返回（兼容前端分组）
- **每日一句**：首页随机典籍摘录 + AI 白话解读（日缓存），`GET /api/daily`
- **全文搜索升级**：pg_trgm 扩展 + 7 个 GIN 索引（texts/persons/events），`similarity()` 相关度排序 + ILIKE 回退兼容短中文词
- **API 测试**：vitest + supertest，28 个测试覆盖典籍 CRUD/搜索/翻译/认证，测试专用数据库 `historyviz_test`，`npm test` 运行
- **后端入口重构**：`app.ts` 导出 Express 实例（测试可导入），`index.ts` 仅负责 dotenv + listen

### 待做
- 翻译质量优化（换模型对比测试）
- 图谱导出为图片
- 移动端适配
- 庄子外篇+杂篇补全（GitHub 限流，改日续传）
- 操作日志 / 审计追踪

## 常用命令

```bash
# 数据库迁移（改了 schema.prisma 后）
cd server && npx prisma migrate dev --name <迁移名>

# 重新生成 Prisma Client
cd server && npx prisma generate

# 补充种子（安全，已存在则跳过）
cd server && npx tsx prisma/seed-more.ts

# 打开 Prisma Studio（可视化查看数据库）
cd server && npx prisma studio

# 批量 LLM 分析（对全部典籍逐一执行 DeepSeek 深度分析，支持分段容错）
cd server && npx tsx scripts/batch-llm-analyze.ts

# 导入史记全文（从 GitHub 抓取八书/世家/列传，已有则跳过）
cd server && npx tsx scripts/import-shiji.ts

# TypeScript 类型检查
npx tsc --noEmit           # 前端
cd server && npx tsc --noEmit  # 后端

# 运行测试
cd server && npm test            # 全部（28 个）
cd server && npx vitest run      # 同 npm test

# 生产构建
npx vite build              # 前端 → server/dist-client/
cd server && NODE_ENV=production npx tsx src/index.ts  # 生产模式启动（前端+后端合并）
```

## 已知注意事项

- **PostgreSQL 必须先于后端启动**，否则后端能启动但所有数据库操作静默失败
- **数据持久存储在 d:/postgres/data/**，重启不会丢失。每天启动只需按顺序执行启动命令
- **WSL 下 curl 中文会乱码**，测试翻译接口请用 Node.js fetch
- **删除典籍会级联删除**关联的 PersonOnText、Relation、Event、Annotation
- **史记数据源**：`alephpi/24histories-simplified-chinese` GitHub 仓库，`import-shiji.ts` 解析 HTML `<p>` 标签提取原文，已有则跳过可安全重复运行
- **前端 API 端口**：`.env` 的 `VITE_API_URL` 必须指向后端端口（5194），否则列表空白
- **GitHub API 限流**：未认证每小时 60 次。导入脚本中目录列举用 API，文本下载用 raw URL 可避免限流
- **数据源**：二十四史用 `alephpi/24histories-simplified-chinese`，经典用 `NiuTrans/Classical-Modern`
- **批量翻译长文本**：`POST /api/translate/batch` 会自动分段（每段 ~1500 字），不必手动拆分
- **内网穿透**：`cloudflared tunnel --url http://localhost:5193` 和 `5194`，每次重启域名随机变化，需更新 `.env`
- **本地代理**：如果 GitHub 被墙，`curl -x http://127.0.0.1:7890` 走系统代理
- **测试数据库**：`historyviz_test` 独立于开发库，`.env.test` 配置连接。迁移需手动同步：`DATABASE_URL="postgresql://postgres@localhost:5432/historyviz_test?schema=public" npx prisma migrate deploy`
- **测试并行**：vitest 默认多线程并行跑测试文件，共享数据库会有数据冲突。已在 `vitest.config.ts` 设 `fileParallelism: false` 顺序执行
- **flex 列子元素必须加 `min-h-0`**：详情页 tab 内容外层 wrapper 若缺 `min-h-0`（即 `min-height: 0`），flex 子元素默认 `min-height: auto` 不收缩，长内容撑破父容器，被 `overflow: hidden` 裁掉，表现为页面无法滚动到底
- **关系图谱 `linkCanvasObject` 判空**：d3 力模拟初始化阶段 `link.source`/`link.target` 可能为 `undefined`，校验时需 `!s || !t` 前置判空后再访问 `.x`，否则 TypeError
- **图谱力导向参数**：电荷力需动态 `-min(2000, 80 × 节点数)`，加中心引力 `strength(0.3)`，预热 tick 400+，衰减系数 `0.001` 让布局充分展开
- **`.env` 中的 `VITE_API_URL`**：若指向已过期的 Cloudflare tunnel 地址，前端列表会显示"暂无数据"。本地开发时应设为 `http://localhost:5194`

## 数据库红线（绝对不能做）

- **严禁清空数据库**：不允许执行 `DELETE FROM ...`、`TRUNCATE`、`DROP TABLE`、`prisma migrate reset`
- **种子脚本只追加不覆盖**：`prisma db seed` 只运行一次，重复运行会因唯一约束报错。不要为了解决冲突去清库
- **补充种子用 `seed-more.ts`**：已内置"已存在则跳过"的保护逻辑，安全可重复运行

## 项目理念

中华民族源远流长的历史，很多重要的东西正在被遗忘。前贤留给我们的遗藏，充斥着太多误解。
做这件事的初心：路漫漫其修远兮，吾将上下而求索。
