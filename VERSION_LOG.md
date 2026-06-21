# HistoryViz 版本记录

## v1.0 - 最佳物理效果 (2026-05-01)

**版本ID**: `1590c7a` (可用 website_version_manager 回退)

**效果描述**: 丝滑拖动自适应，圆形均匀分布，连线美观

**关键参数** (src/components/RelationGraph.tsx):

```javascript
physics: {
  solver: 'forceAtlas2Based',
  forceAtlas2Based: {
    gravitationalConstant: -100,  // 排斥力 - 节点间距适中
    centralGravity: 0.01,         // 中心引力 - 轻微向心
    springLength: 140,            // 连线长度
    springConstant: 0.15,         // 弹性 - 回弹跟手
    damping: 0.5,                 // 阻尼 - 丝滑不卡顿
    avoidOverlap: 0.7,            // 防重叠 - 适中
  },
  stabilization: { enabled: false }, // 稳定后持续微调
  maxVelocity: 20,                // 最大速度 - 流畅
  minVelocity: 0.05,              // 最小速度 - 温和
  timestep: 0.4,                  // 时间步 - 连续
}
```

**已实现功能**:
- 2D力导向关系图谱（vis-network）
- 点击人物高亮关联节点
- 搜索框定位人物
- 关系类型筛选（父子/禅让/君臣/敌对等）
- 划词翻译弹窗（左右分栏）
- 事件时间线
- 文件上传（txt/docx）
- AI分析/翻译（支持16+模型）

---

## 回退方法

### 方式一：通过版本管理器（推荐）
```
版本ID: 1590c7a
```

### 方式二：手动恢复参数
如果只需要恢复物理效果，将 RelationGraph.tsx 中的 physics 配置替换为上面的关键参数即可。
