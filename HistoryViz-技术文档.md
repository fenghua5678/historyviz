# HistoryViz 项目技术文档

> 最后更新：2026-05-08
> 状态：全栈已上线，竹石清韵 UI 重设计完成，翻译缓存+批量分析/翻译已实现
> 目的：让 AI 助手阅读后能快速理解项目全貌，直接给出针对性的下一步开发建议。

---

## 一、项目概述

**HistoryViz** 是一款面向中国古典史料的可视化阅读与分析平台。

用户上传或粘贴古文史料（如《史记·五帝本纪》），系统会自动：
1. 提取所有人物（帝王、臣官、皇室等）
2. 识别人物之间的关系（父子、禅让、君臣、敌对等）
3. 梳理事件时间线
4. 以交互式关系图谱和事件时间线展示
5. 支持划词翻译古文到白话文（规则词典 + AI 翻译）
6. 支持 AI 分析长文本（SSE 流式、分段处理、进度反馈）

**核心目标**：降低古文阅读门槛，用可视化方式呈现历史人物关系网络。

**项目初心**：中华民族源远流长的历史，很多重要的东西正在被遗忘。前贤遗藏充斥误解。
路漫漫其修远兮，吾将上下而求索。

---

## 二、技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 19 + TypeScript 5.9 + Vite 7 |
| 样式 | Tailwind CSS 3 + Radix UI + shadcn/ui |
| 关系图谱 | ECharts Graph（力导向布局） |
| 时间线 | 自定义 CSS 组件 |
| 文档解析 | mammoth.js（Word 文档转文本） |
| 图标 | lucide-react |
| 后端 | Express 5 + Prisma 6 |
| 数据库 | PostgreSQL 15（本地安装 `D:/postgres/`） |
| AI 接口 | DeepSeek API（通过后端代理，server/.env 配置） |
| 认证 | JWT（jsonwebtoken + bcryptjs） |

---

## 三、目录结构

```
d:\history\
├── src/                         # 前端
│   ├── App.tsx                  # 主布局：左右分栏 + 可拖拽分割条
│   ├── main.tsx                 # 入口
│   ├── pages/
│   │   ├── Home.tsx             # 首页
│   │   ├── LoginPage.tsx        # 登录/注册
│   │   ├── TextListPage.tsx     # 典籍列表（单篇新增 + 批量上传）
│   │   ├── TextDetailPage.tsx   # 典籍详情（原文 + 分析 + 可视化）
│   │   ├── PersonListPage.tsx   # 人物列表
│   │   └── PersonDetailPage.tsx # 人物详情（含 dynasty/office/origin 等新字段）
│   ├── components/
│   │   ├── TextPanel.tsx        # 原文面板（划词翻译、文件上传、AI 分析按钮、进度条）
│   │   ├── RelationGraph.tsx    # 关系图谱（ECharts 力导向）
│   │   ├── TimelineView.tsx     # 事件时间线
│   │   └── ui/                  # shadcn/ui 组件库
│   ├── lib/
│   │   ├── api.ts               # 前端 API 封装（fetchApi + 所有端点）
│   │   ├── translator.ts        # 规则翻译（词典 + 句式 + 完整句子匹配）
│   │   ├── llmClient.ts         # LLM 调用客户端（前端直连，目前主要用于旧代码）
│   │   └── analyzer.ts          # 规则分析引擎
│   └── types/index.ts           # 前端类型定义
│
├── server/                      # 后端
│   ├── src/
│   │   ├── index.ts             # Express 入口（cors、路由注册、错误处理）
│   │   ├── routes/
│   │   │   ├── texts.ts         # 典籍 CRUD + 级联删除
│   │   │   ├── persons.ts       # 人物查询
│   │   │   ├── relations.ts     # 关系查询
│   │   │   ├── events.ts        # 事件查询
│   │   │   ├── analyze.ts       # AI 分析（SSE 流式 + 分段 + 双模型）
│   │   │   ├── translate.ts     # AI 翻译（通过后端调 DeepSeek）
│   │   │   ├── auth.ts          # 登录/注册
│   │   │   └── annotations.ts   # 批注
│   │   └── lib/
│   │       ├── prisma.ts        # Prisma 客户端实例
│   │       └── analyzer.ts      # 规则分析器
│   └── prisma/
│       ├── schema.prisma        # 数据模型定义
│       └── seed.ts              # 种子数据（五帝本纪 35 人物 + 17 事件）
│
├── server/.env                  # 环境变量
├── CLAUDE.md                    # 项目规范（AI 必读）
└── HistoryViz-技术文档.md        # 本文件
```

---

## 四、数据模型

```
User ──1:N── Annotation ──N:1── Text
Text ──M:N── Person（通过 PersonOnText 关联表，级联删除）
Text ──1:N── Relation（fromId → Person, toId → Person）
Text ──1:N── Event（含 relatedPeople 字符串数组）
```

### Person 模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| name | String | 人物名 |
| fullName? | String | 全名 |
| title? | String | 称号 |
| group | String | 分组（emperor/royal/official/enemy/other） |
| description? | String | 描述 |
| dynasty? | String | 朝代（上古/五帝时期等） |
| birthYear? | String | 出生年 |
| deathYear? | String | 去世年 |
| office? | String | 官职/身份 |
| location? | String | 活动地点 |
| origin? | String | 籍贯/出身 |

### Event 模型
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 主键 |
| title | String | 事件名 |
| timeNote? | String | 时间描述 |
| order | Int | 排序 |
| description | String | 描述 |
| category | String | 分类（war/politics/ritual/appointment/punishment/other） |
| location? | String | 发生地 |
| significance? | String | 意义/影响 |
| relatedPeople | String[] | 关联人物 ID 列表 |

---

## 五、API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/texts | 典籍列表 |
| GET | /api/texts/:id | 典籍详情（含 content） |
| GET | /api/texts/:id/analysis | 典籍分析结果（人物+关系+事件） |
| POST | /api/texts | 创建典籍（title, source?, content） |
| DELETE | /api/texts/:id | 删除典籍（级联删除所有关联数据） |
| POST | /api/analyze | AI 分析（非流式，返回 JSON） |
| POST | /api/analyze/stream | AI 分析（SSE 流式，支持分段+进度+双模型） |
| POST | /api/translate | AI 翻译（text, apiKey?, endpoint?, model?） |
| GET | /api/persons | 人物列表 |
| GET | /api/persons/:id | 人物详情 |
| GET | /api/relations | 关系列表（支持 textId/type 筛选） |
| GET | /api/events | 事件列表（支持 textId/category 筛选） |
| POST | /api/auth/login | 登录 |
| POST | /api/auth/register | 注册 |
| GET/POST | /api/annotations | 批注 |

---

## 六、核心功能实现细节

### 6.1 关系图谱（RelationGraph.tsx）

**引擎**：ECharts Graph 系列，force 布局。

**已实现功能**：
- 点击节点 → 高亮关联节点和连线，其他淡化
- 搜索框 → 自动定位并聚焦到对应节点
- 关系筛选 → 全部/父子/禅让/君臣/敌对/夫妻/其他
- 滚轮缩放 → 0.2x ~ 4x 范围
- 拖拽节点 → 力导向自适应重排
- 暗色/亮色模式切换

**关键参数**：
```typescript
force: {
  repulsion: 600,
  gravity: 0.08,
  edgeLength: [80, 180],
  friction: 0.4,
  layoutAnimation: true,
}
```

### 6.2 划词翻译（TextPanel.tsx + translator.ts + translate.ts）

**触发方式**：在原文 textarea 中选中任意文字 → 弹出翻译卡片。

**翻译流程**：
1. `textarea.selectionStart/End` 获取选中文本
2. 立即显示规则翻译（`translator.ts` 中的 DICT + fullSentences + inferMeaning）
3. 同时调用后端 `POST /api/translate`（通过 DeepSeek API）
4. AI 翻译结果替换规则翻译
5. 弹窗左右分栏：左边翻译，右边原文

**规则翻译覆盖**：40+ 完整句子翻译 + 90+ 词汇/短语 + 句式模式匹配。
**AI 翻译**：通过后端代理，使用 server/.env 中的 DeepSeek 配置，前端无需 API Key。

### 6.3 AI 分析（analyze.ts，SSE 流式）

**流程**：
1. 前端调用 `POST /api/analyze/stream`（SSE）
2. 后端将长文本分段（chunkText，2000 字/段，200 字重叠）
3. 逐段调用 DeepSeek 提取人物/关系/事件
4. 每段处理完推送 `chunk_done` 事件（含进度）
5. 合并所有段结果（mergeResults，去重合并）
6. 可选双模型模式：先便宜模型初筛，再贵模型精分析
7. 持久化到数据库，推送 `done` 事件

**前端进度展示**：TextPanel 中的进度条（准备中/分析中/精分析中/合并结果/完成）。

### 6.4 批量上传（TextListPage.tsx）

- "批量上传"按钮 → 选择多个 .txt/.docx 文件
- 文件名自动作为标题，可统一出处（默认"史记"）
- 逐个调用 `POST /api/texts` 创建
- 实时显示状态：待上传/上传中/完成/失败
- 完成后自动刷新列表

### 6.5 规则分析引擎（analyzer.ts）

**不依赖 API**，纯本地计算：
- `KNOWN_NAMES`：人名词典映射
- `RELATION_PATTERNS`：关系关键词模式（"娶"→夫妻，"之子"→父子等）
- `EVENT_PATTERNS`：事件关键词模式（"战于"→战争，"崩"→政治等）

---

## 七、环境变量（server/.env）

```env
DATABASE_URL="postgresql://postgres@localhost:5432/historyviz?schema=public"
JWT_SECRET="historyviz-dev-secret-change-in-production"
OPENAI_API_KEY="sk-..."                                    # DeepSeek API Key
OPENAI_ENDPOINT="https://api.deepseek.com/v1/chat/completions"
OPENAI_MODEL="deepseek-chat"
PORT=3001
```

**优先级**：OPENAI_ENDPOINT 和 OPENAI_MODEL 优先于前端传入的值。改模型只改这里。

---

## 八、已实现功能清单

- [x] 典籍管理：新增（单篇/批量）、删除、查看详情
- [x] PostgreSQL 数据持久化
- [x] 用户认证（JWT 登录/注册）
- [x] 2D 力导向关系图谱（ECharts）
- [x] 点击高亮关联节点 + 搜索定位 + 关系筛选
- [x] 事件时间线
- [x] 划词翻译（规则词典 + AI 翻译通过后端）
- [x] AI 分析（SSE 流式 + 分段处理 + 进度反馈）
- [x] 双模型分析模式（初筛 + 精分析）
- [x] 文件上传（txt/docx，单篇 + 批量）
- [x] 暗色/亮色模式切换
- [x] 可拖拽分割条调整面板宽度
- [x] 人物详情页（含 dynasty/office/origin/birthYear/deathYear 等字段）
- [x] 数据导出 JSON
- [x] 模型配置（16 个预设 + 自定义）

---

## 九、下一步改进方向

### 高优先级

1. **逐句对照阅读** — 左边古文原文，右边逐句白话文。最直接影响"能不能读下去"。
2. **难点字词悬浮释义** — 鼠标悬停在生僻字/人名/地名上直接显示注释，不用选中弹窗。
3. **章节导航** — 二十四史、十三经都是大部头，需要目录树/章节跳转。
4. **批量导入更多典籍** — 找现成数据源（ctext.org/GitHub），写批量导入脚本。

### 中优先级

5. **时间轴 + 地图联动** — 把事件和地理位置关联，历史从文字变成画面。
6. **多史料对比** — 同时加载不同典籍对同一事件的记载，并列展示差异。
7. **用户笔记系统** — 每个人物/事件加"我的笔记"按钮。

### 低优先级

8. **AI 对话助手** — 右下角悬浮聊天窗口，可问"黄帝和炎帝是什么关系？"
9. **图谱导出为图片** — 一键保存当前关系图谱为 PNG。
10. **社区注释** — 用户可以对古文做公开注释和翻译纠错。

---

## 十、给 AI 的建议

如果你是 AI 助手，读完这份文档后：

1. **先读 CLAUDE.md** — 启动顺序、已知坑点都在那里
2. **PostgreSQL 必须先于后端启动** — 否则后端能启动但数据库操作静默失败
3. **直接给出代码修改方案** — 不需要解释技术栈，直接改对应文件
4. **保持现有架构不变** — 不要引入新的技术栈，除非用户明确要求
5. **ECharts 响应式** — 面板宽度变化后需要调用 `chart.resize()`
6. **中文显示** — 所有面向用户的文字都是中文
7. **暗色/亮色双模式兼容** — 修改颜色时要考虑两种模式
8. **Windows 下 curl 中文乱码** — 测试翻译接口请用 Node.js fetch
9. **Radix Dialog + 文件上传** — 用 `<label>` 包裹 `<input type="file">`，不要用 ref 触发
10. **前端默认 model 会被后端覆盖** — .env 中的 OPENAI_MODEL 优先级最高
