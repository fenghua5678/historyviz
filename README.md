# HistoryViz - 史料人物关系与事件时间线可视化

一个专门用于分析中国古典史料的可视化工具，自动提取人物关系、事件时间线，并以交互式图谱呈现。

## 在线预览

https://yobhrqvs3hrt2.ok.kimi.link（预览环境，可能过期）

## 技术栈

- React 19 + TypeScript + Vite
- Tailwind CSS + shadcn/ui
- vis-network（关系图谱）
- mammoth（Word 文档解析）

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 功能

- **文本粘贴**：直接粘贴古文进行分析
- **文件上传**：支持 .txt 和 .docx 拖拽上传
- **规则分析**：不依赖 API，用内置词典快速提取人物和事件
- **AI 分析**：接入 OpenAI / DeepSeek / 通义千问等 LLM API，深度结构化抽取
- **关系图谱**：力导向布局，可视化人物血缘、君臣、敌对、禅让等关系
- **事件时间线**：按叙事顺序排列重要事件，分类标注（战争、政治、任命等）
- **数据导出**：将分析结果导出为 JSON

## 部署到 Vercel

1. 将代码推送到 GitHub
2. 在 [vercel.com](https://vercel.com) 导入该仓库
3. 构建命令保持默认：`npm run build`
4. 输出目录保持默认：`dist`
5. 部署后即可获得永久链接

## 自定义 API 配置

点击工具栏的设置图标，输入你的 API Key：
- OpenAI: `sk-...`
- DeepSeek: 使用 `https://api.deepseek.com/v1/chat/completions`
- 通义千问: 使用兼容 OpenAI 格式的 endpoint

## 项目结构

```
src/
  components/     # 可视化组件
    TextPanel.tsx      # 文本输入与文件上传
    RelationGraph.tsx  # 关系图谱
    TimelineView.tsx   # 事件时间线
  data/           # 示例数据
    sampleData.ts      # 《五帝本纪》预制数据
  lib/            # 核心逻辑
    analyzer.ts        # 规则分析与 LLM 分析引擎
  types/          # 类型定义
    index.ts
  App.tsx         # 主布局
```
