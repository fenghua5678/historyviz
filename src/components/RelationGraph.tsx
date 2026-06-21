import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import type { ForceGraphMethods } from 'react-force-graph-2d';
import type { AnalysisResult } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, X, Sun, Moon, RotateCcw } from 'lucide-react';

const GROUP_CFG: Record<string, { color: string; glow: string; size: number; label: string }> = {
  emperor:  { color: '#fbbf24', glow: '#f59e0b', size: 16, label: '帝王' },
  royal:    { color: '#f472b6', glow: '#ec4899', size: 11, label: '皇室' },
  official: { color: '#60a5fa', glow: '#3b82f6', size: 9, label: '臣官' },
  enemy:    { color: '#ef4444', glow: '#dc2626', size: 12, label: '敌对' },
  other:    { color: '#a1a1aa', glow: '#6b7280', size: 8, label: '其他' },
};

const DEGREE_AGGREGATION_THRESHOLD = 8;
type ViewMode = 'global' | 'focus';

const EDGE_CFG: Record<string, { color: string; width: number }> = {
  father:    { color: '#60a5fa', width: 1.5 },
  husband:   { color: '#f472b6', width: 1 },
  wife:      { color: '#f472b6', width: 1 },
  monarch:   { color: '#fbbf24', width: 1.5 },
  minister:  { color: '#34d399', width: 1.5 },
  enemy:     { color: '#ef4444', width: 2 },
  brother:   { color: '#60a5fa', width: 1.5 },
  abdicate:  { color: '#a78bfa', width: 2.5 },
  other:     { color: '#6b7280', width: 1 },
};

const RELATION_TYPES = [
  { key: 'all', label: '全部' },
  { key: 'father', label: '父子' },
  { key: 'abdicate', label: '禅让' },
  { key: 'monarch', label: '君臣' },
  { key: 'enemy', label: '敌对' },
  { key: 'husband', label: '夫妻' },
  { key: 'other', label: '其他' },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyNode = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyLink = any;

interface Props {
  data: AnalysisResult;
  onSelectPerson?: (id: string) => void;
}

export default function RelationGraph({ data, onSelectPerson }: Props) {
  const fgRef = useRef<ForceGraphMethods>();
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [dims, setDims] = useState({ w: 800, h: 600 });
  const [viewMode, setViewMode] = useState<ViewMode>('global');
  const [focusCenter, setFocusCenter] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // Refs for canvas callbacks (avoid stale closures)
  const darkRef = useRef(isDarkMode);
  useEffect(() => { darkRef.current = isDarkMode; }, [isDarkMode]);
  const selRef = useRef(selectedId);
  useEffect(() => { selRef.current = selectedId; }, [selectedId]);
  const viewModeRef = useRef(viewMode);
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);

  // --- 图谱数据 ---
  const graphData = useMemo(() => {
    const filtered = activeFilter === 'all'
      ? data.relations
      : data.relations.filter((r) => r.type === activeFilter);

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

    // Focus mode: only show 2-degree relationships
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
      const visibleNodes = allNodes.filter((n) => visibleIds.has(n.id)).map((n) => ({ ...n, hiddenEdgeCount: 0 }));
      const visibleLinks = [...oneDegreeLinks, ...secondDegreeLinks].map(r => ({
        ...r,
        source: r.from,
        target: r.to,
      }));

      return { nodes: visibleNodes, links: visibleLinks };
    }

    // Global mode: hide edges of unexpanded hub nodes
    const expandedSet = expandedNodes;
    const hiddenLinks = new Set<string>();
    for (const r of filtered) {
      const fromHub = allNodes.find((n) => n.id === r.from)?.isHub;
      const toHub = allNodes.find((n) => n.id === r.to)?.isHub;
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
    ).map(r => ({
      ...r,
      source: r.from,
      target: r.to,
    }));

    // Count hidden edges for each hub node
    const hubHiddenCount = new Map<string, number>();
    for (const r of filtered) {
      const key = `${r.from}-${r.to}-${r.type}`;
      if (hiddenLinks.has(key)) {
        hubHiddenCount.set(r.from, (hubHiddenCount.get(r.from) || 0) + 1);
        hubHiddenCount.set(r.to, (hubHiddenCount.get(r.to) || 0) + 1);
      }
    }

    const resultNodes = allNodes.map((n) => ({
      ...n,
      hiddenEdgeCount: hubHiddenCount.get(n.id) || 0,
    }));

    return { nodes: resultNodes, links: visibleLinks };
  }, [data, activeFilter, viewMode, focusCenter, expandedNodes]);

  // --- 容器尺寸 ---
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setDims({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // --- 力导向参数调优 ---
  useEffect(() => {
    const fg = fgRef.current as Record<string, unknown> | undefined;
    if (!fg) return;
    const d3Force = (fg.d3Force as (name: string) => Record<string, unknown> | undefined)?.bind(fg);
    if (!d3Force) return;

    // 电荷力：负值越大节点排斥越强
    const charge = d3Force('charge');
    if (charge && typeof (charge as any).strength === 'function') {
      (charge as any).strength(-Math.min(2000, 80 * graphData.nodes.length));
    }

    // 连线长度
    const link = d3Force('link');
    if (link && typeof (link as any).distance === 'function') {
      (link as any).distance(120);
    }

    // 中心引力：防止节点飘散
    const center = d3Force('center');
    if (center && typeof (center as any).strength === 'function') {
      (center as any).strength(0.3);
    }

    // 预热更多 tick 让布局充分展开
    fgRef.current?.zoomToFit?.(400);
  }, [graphData]);

  // --- Canvas 绘制：节点 ---
  const nodeCanvasObject = useCallback((node: AnyNode, ctx: CanvasRenderingContext2D, gs: number) => {
    if (typeof node.x !== 'number' || typeof node.y !== 'number' || isNaN(node.x) || isNaN(node.y)) return;
    const cfg = GROUP_CFG[node.group] || GROUP_CFG.other;
    const r = cfg.size;
    const dark = darkRef.current;
    const sel = selRef.current;
    const isSelected = sel === node.id;

    // glow
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + 8, 0, 2 * Math.PI);
      ctx.fillStyle = cfg.glow + '33';
      ctx.fill();
    }

    // circle
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
    ctx.fillStyle = cfg.color;
    ctx.fill();
    ctx.lineWidth = isSelected ? 3 : 1.5;
    ctx.strokeStyle = cfg.glow;
    ctx.stroke();

    // label — LOD by zoom（缩小放大，字号不缩）
    const label = node.title || node.name;
    if (label && gs >= 0.4) {
      const base = (node.group === 'emperor' || node.degree >= 5) ? 17 : 14;
      const fs = Math.max(10, base / Math.min(gs, 1.0));
      ctx.font = `${fs}px "Noto Serif SC", "Microsoft YaHei", "PingFang SC", sans-serif`;
      ctx.fillStyle = dark ? '#e2e8f0' : '#1e293b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(label, node.x, node.y + r + 3);
    }

    // Hub node badge: show count of hidden edges
    if (node.isHub && node.hiddenEdgeCount > 0 && viewModeRef.current === 'global') {
      const badgeR = 12;
      ctx.beginPath();
      ctx.arc(node.x + r, node.y - r, badgeR, 0, 2 * Math.PI);
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${node.hiddenEdgeCount}`, node.x + r, node.y - r);
    }
  }, []);

  // --- Canvas 绘制：节点点击区域 ---
  const nodePointerAreaPaint = useCallback((node: AnyNode, color: string, ctx: CanvasRenderingContext2D) => {
    const cfg = GROUP_CFG[node.group] || GROUP_CFG.other;
    ctx.beginPath();
    ctx.arc(node.x, node.y, cfg.size + 5, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }, []);

  // --- Canvas 绘制：连线 ---
  const linkCanvasObject = useCallback((link: AnyLink, ctx: CanvasRenderingContext2D, gs: number) => {
    const cfg = EDGE_CFG[link.type] || EDGE_CFG.other;
    const s = link.source;
    const t = link.target;
    if (!s || !t || typeof s.x !== 'number' || typeof t.x !== 'number') return;

    const sel = selRef.current;
    const isHL = sel && (s.id === sel || t.id === sel);
    const alpha = isHL ? 0.9 : 0.35;
    const lw = (isHL ? cfg.width + 1 : cfg.width) / Math.max(gs * 0.7, 0.4);

    // line
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = lw;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // arrow at target
    const tCfg = GROUP_CFG[t.group] || GROUP_CFG.other;
    const angle = Math.atan2(t.y - s.y, t.x - s.x);
    const tipX = t.x - Math.cos(angle) * (tCfg.size + 2);
    const tipY = t.y - Math.sin(angle) * (tCfg.size + 2);
    const al = 5 / Math.max(gs, 0.5);

    ctx.fillStyle = cfg.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
      tipX - al * Math.cos(angle - 0.6),
      tipY - al * Math.sin(angle - 0.6),
    );
    ctx.lineTo(
      tipX - al * Math.cos(angle + 0.6),
      tipY - al * Math.sin(angle + 0.6),
    );
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // label at midpoint — 始终显示关系类型
    if (gs >= 0.4) {
      const mx = (s.x + t.x) / 2;
      const my = (s.y + t.y) / 2;
      const fs = Math.max(9, 13 / Math.min(gs, 1.0));
      // 半透明底色防遮挡连线
      ctx.font = `${fs}px "Noto Serif SC", sans-serif`;
      const tm = ctx.measureText(link.typeLabel);
      const pw = tm.width + 6;
      const ph = fs + 4;
      ctx.fillStyle = darkRef.current ? 'rgba(10,10,15,0.7)' : 'rgba(250,248,243,0.8)';
      ctx.fillRect(mx - pw / 2, my - ph / 2 - 4 / gs, pw, ph);
      ctx.fillStyle = cfg.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 0.9;
      ctx.fillText(link.typeLabel, mx, my - 4 / gs);
      ctx.globalAlpha = 1;
    }
  }, []);

  // --- 事件 ---
  const onNodeClick = useCallback((node: AnyNode) => {
    if (viewMode === 'global') {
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
      setFocusCenter(node.id);
      setSelectedId(node.id);
      onSelectPerson?.(node.id);
    }
  }, [viewMode, onSelectPerson]);

  const onBgClick = useCallback(() => setSelectedId(null), []);

  // --- 搜索 ---
  const handleSearch = useCallback((text: string) => {
    setSearchText(text);
    if (!text.trim()) { setSelectedId(null); return; }
    const matched = data.people.find((p) => p.name.includes(text) || (p.title && p.title.includes(text)));
    if (matched) {
      setSelectedId(matched.id);
      const nd = graphData.nodes.find((n) => n.id === matched.id);
      if (nd && fgRef.current) {
        fgRef.current.centerAt(nd.x || 0, nd.y || 0, 400);
        setTimeout(() => fgRef.current?.zoom(2.5, 600), 150);
      }
    }
  }, [data, graphData.nodes]);

  const handleFilter = useCallback((key: string) => setActiveFilter(key), []);

  // --- 重置 ---
  const handleReset = useCallback(() => {
    fgRef.current?.zoomToFit(500);
    setSelectedId(null);
  }, []);

  // --- 工具栏操作 ---
  const activePerson = data.people.find((p) => p.id === selectedId);
  const stats = useMemo(() => ({ people: data.people.length, relations: data.relations.length }), [data]);

  return (
    <div className="flex flex-col h-full" style={{ background: isDarkMode ? '#0a0a0f' : '#faf8f3' }}>
      {/* 工具栏 */}
      <div
        className="shrink-0 border-b px-4 py-3 space-y-3"
        style={{ background: isDarkMode ? '#0f0f1a' : '#f5f0e8', borderColor: isDarkMode ? '#1e1e2e' : '#d4c4a8' }}
      >
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold" style={{ fontFamily: '"Noto Serif SC", serif', color: isDarkMode ? '#fde68a' : '#92400e', letterSpacing: '0.2em' }}>
            关系图谱
          </h1>
          <div className="flex items-center gap-2">
            <button onClick={handleReset} className="p-1.5 rounded-full transition-colors" style={{ background: isDarkMode ? '#1e1e2e' : '#e8e0d0' }} aria-label="重置视图">
              <RotateCcw className="w-3.5 h-3.5" style={{ color: isDarkMode ? '#94a3b8' : '#78716c' }} />
            </button>
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-1.5 rounded-full transition-colors" style={{ background: isDarkMode ? '#1e1e2e' : '#e8e0d0' }} aria-label="切换模式">
              {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-amber-700" />}
            </button>
            <Badge variant="outline" className={`text-[10px] ${isDarkMode ? 'border-amber-800/30 text-amber-400/60' : 'border-amber-300 text-amber-700'}`}>{stats.people} 人物</Badge>
            <Badge variant="outline" className={`text-[10px] ${isDarkMode ? 'border-amber-800/30 text-amber-400/60' : 'border-amber-300 text-amber-700'}`}>{stats.relations} 关系</Badge>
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
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <Input value={searchText} onChange={(e) => handleSearch(e.target.value)} placeholder="搜索人物，如：舜、黄帝..."
            className={`pl-8 h-8 text-xs ${isDarkMode ? 'bg-[#1a1a2e] border-[#2e2e3e] text-gray-200 placeholder:text-gray-600' : 'bg-white border-[#d4c4a8] text-gray-800 placeholder:text-gray-400'}`}
          />
          {searchText && (
            <button onClick={() => handleSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {RELATION_TYPES.map((rt) => (
            <button key={rt.key} onClick={() => handleFilter(rt.key)} aria-pressed={activeFilter === rt.key}
              className={`px-3 py-0.5 rounded-full text-[10px] font-medium transition-all ${
                activeFilter === rt.key
                  ? isDarkMode ? 'text-amber-200 border border-amber-500/40 bg-amber-950/30' : 'text-amber-800 border border-amber-400 bg-amber-100'
                  : isDarkMode ? 'text-gray-500 border border-gray-700/30 bg-[#1a1a2e] hover:text-gray-300' : 'text-gray-600 border border-gray-300 bg-white hover:text-gray-800'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>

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
      </div>

      {/* 图谱区域 */}
      <div ref={containerRef} className="flex-1 relative">
        <ForceGraph2D
          ref={fgRef}
          graphData={graphData}
          width={dims.w}
          height={dims.h}
          backgroundColor={isDarkMode ? '#0a0a0f' : '#faf8f3'}
          nodeCanvasObject={nodeCanvasObject}
          nodeCanvasObjectMode={() => 'replace'}
          nodePointerAreaPaint={nodePointerAreaPaint}
          linkCanvasObject={linkCanvasObject}
          linkCanvasObjectMode={() => 'replace'}
          onNodeClick={onNodeClick}
          onBackgroundClick={onBgClick}
          nodeRelSize={14}
          linkDirectionalArrowLength={0}
          d3AlphaDecay={0.001}
          d3AlphaMin={0}
          d3VelocityDecay={0.2}
          warmupTicks={400}
          cooldownTicks={50}
          minZoom={0.2}
          maxZoom={8}
          enableNodeDrag
          enableZoomInteraction
          enablePanInteraction
        />

        {/* 空状态 */}
        {data.people.length === 0 && data.relations.length === 0 && (
          <div className={`absolute inset-0 flex items-center justify-center text-sm pointer-events-none ${isDarkMode ? 'text-gray-500' : 'text-stone-gray'}`}>
            暂无关系数据
          </div>
        )}

        {/* 操作提示 */}
        <div className={`absolute bottom-3 left-4 text-[10px] font-mono tracking-widest pointer-events-none select-none ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`}>
          滚轮缩放 · 拖拽平移 · 拖拽节点 · 点击节点查看详情
        </div>

        {/* 图例 */}
        <div role="list" className="absolute top-3 right-3 flex flex-col gap-1.5 pointer-events-none rounded-lg p-2 z-10"
          style={{ background: isDarkMode ? 'rgba(15,15,26,0.8)' : 'rgba(255,255,255,0.9)', border: `1px solid ${isDarkMode ? '#1e1e2e' : '#d4c4a8'}` }}>
          {Object.entries(GROUP_CFG).map(([, cfg]) => (
            <div key={cfg.label} role="listitem" className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color, boxShadow: `0 0 6px ${cfg.glow}` }} />
              <span className={`text-[9px] ${isDarkMode ? 'text-gray-500' : 'text-gray-600'}`}>{cfg.label}</span>
            </div>
          ))}
        </div>

        {/* 选中人物卡片 */}
        {activePerson && (
          <div className="absolute top-3 left-3 max-w-[220px] pointer-events-none z-10">
            <div className="rounded-lg px-3 py-2" style={{ background: isDarkMode ? 'rgba(15,15,26,0.85)' : 'rgba(255,255,255,0.95)', border: `1px solid ${isDarkMode ? '#f59e0b22' : '#d4c4a880'}` }}>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: GROUP_CFG[activePerson.group]?.color, boxShadow: `0 0 6px ${GROUP_CFG[activePerson.group]?.glow}` }} />
                <span className={`text-xs font-semibold ${isDarkMode ? 'text-amber-100' : 'text-amber-800'}`}>{activePerson.title || activePerson.name}</span>
                {activePerson.fullName && <span className={`text-[9px] ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>{activePerson.fullName}</span>}
              </div>
              <p className={`text-[10px] leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{activePerson.description}</p>
              {viewMode === 'global' && (
                <button
                  className={`mt-2 text-[10px] px-2 py-0.5 rounded pointer-events-auto ${
                    isDarkMode ? 'text-amber-400 bg-amber-950/30 hover:bg-amber-950/50' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                  }`}
                  onClick={() => { setViewMode('focus'); setFocusCenter(activePerson.id); }}
                >
                  以此为起点查看关系 →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

