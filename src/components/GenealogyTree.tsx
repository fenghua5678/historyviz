import { useRef, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AnalysisResult } from '@/types'
import { zoom as d3Zoom, zoomIdentity } from 'd3-zoom'
import { select } from 'd3-selection'

interface TreeNode {
  id: string
  name: string
  title?: string
  group?: string
  depth: number
  children: TreeNode[]
  relLabel?: string
  x: number
  y: number
  leafCount: number
}

interface Props {
  data: AnalysisResult
}

const LINEAGE_TYPES = ['father', 'son', 'abdicate', 'brother'] as const

function buildTree(people: AnalysisResult['people'], relations: AnalysisResult['relations']): TreeNode | null {
  const lineageRels = relations.filter(r => LINEAGE_TYPES.includes(r.type as any))

  if (lineageRels.length === 0) return null

  const personMap = new Map(people.map(p => [p.id, p]))
  const childParent = new Map<string, { parentId: string; label: string }>()
  const parentChildren = new Map<string, { childId: string; label: string }[]>()

  for (const r of lineageRels) {
    if (r.type === 'father' || r.type === 'abdicate') {
      childParent.set(r.to, { parentId: r.from, label: r.type === 'abdicate' ? '禅让' : r.typeLabel || '' })
      if (!parentChildren.has(r.from)) parentChildren.set(r.from, [])
      parentChildren.get(r.from)!.push({ childId: r.to, label: r.type === 'abdicate' ? '禅让' : '子' })
    } else if (r.type === 'brother') {
      childParent.set(r.to, { parentId: r.from, label: '兄→弟' })
      if (!parentChildren.has(r.from)) parentChildren.set(r.from, [])
      parentChildren.get(r.from)!.push({ childId: r.to, label: '弟' })
    } else if (r.type === 'son') {
      childParent.set(r.from, { parentId: r.to, label: r.typeLabel || '子' })
      if (!parentChildren.has(r.to)) parentChildren.set(r.to, [])
      parentChildren.get(r.to)!.push({ childId: r.from, label: '父' })
    }
  }

  const allIds = new Set([...lineageRels.map(r => r.from), ...lineageRels.map(r => r.to)])
  const roots = [...allIds].filter(id => !childParent.has(id))

  if (roots.length === 0) return null

  function buildNode(id: string, depth: number, relLabel?: string): TreeNode {
    const person = personMap.get(id)
    const children = (parentChildren.get(id) || []).map(c =>
      buildNode(c.childId, depth + 1, c.label)
    )
    const leafCount = children.length === 0 ? 1 : children.reduce((sum, c) => sum + c.leafCount, 0)
    return {
      id,
      name: person?.name || id,
      title: person?.title,
      group: person?.group,
      depth,
      children,
      relLabel,
      x: 0, y: 0,
      leafCount: Math.max(leafCount, 1),
    }
  }

  if (roots.length === 1) {
    return buildNode(roots[0], 0)
  }

  const virtualRoot: TreeNode = {
    id: '__root__',
    name: '',
    depth: -1,
    children: roots.map(r => buildNode(r, 0)),
    x: 0, y: 0,
    leafCount: 1,
  }
  return virtualRoot
}

const NODE_W = 80
const NODE_H = 36
const LEVEL_DX = 180
const NODE_DY = 60

function layoutTree(root: TreeNode) {
  let nextY = 0

  function layout(node: TreeNode, x: number): number {
    node.x = x
    if (node.children.length === 0) {
      node.y = nextY
      nextY += NODE_DY
      return node.y
    }
    const childYs = node.children.map(c => layout(c, x + LEVEL_DX))
    node.y = (childYs[0] + childYs[childYs.length - 1]) / 2
    return node.y
  }

  layout(root, root.depth < 0 ? 20 : 20)
}

const GROUP_COLORS: Record<string, string> = {
  emperor: '#C44E3D',
  royal: '#D4A24E',
  official: '#5B8C5A',
  enemy: '#8B4513',
  other: '#8B8682',
}

interface LinkPath {
  from: { x: number; y: number }
  to: { x: number; y: number }
  label: string
}

export default function GenealogyTree({ data }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [hoveredNode, setHoveredNode] = useState<TreeNode | null>(null)
  const [minimapVisible, setMinimapVisible] = useState(false)
  const navigate = useNavigate()

  const { root, links, svgWidth, svgHeight } = useMemo(() => {
    const r = buildTree(data.people, data.relations)
    if (!r) return { root: null, links: [], svgWidth: 0, svgHeight: 0 }
    layoutTree(r)
    const linkList: LinkPath[] = []
    function collectLinks(node: TreeNode) {
      for (const child of node.children) {
        linkList.push({
          from: { x: node.x + NODE_W, y: node.y + NODE_H / 2 },
          to: { x: child.x, y: child.y + NODE_H / 2 },
          label: child.relLabel || '',
        })
        collectLinks(child)
      }
    }
    collectLinks(r)
    const nodes = getAllNodes(r)
    const maxX = Math.max(...nodes.map(n => n.x)) + NODE_W + 60
    const maxY = Math.max(...nodes.map(n => n.y)) + NODE_H + 40
    return { root: r, links: linkList, svgWidth: Math.max(maxX, 800), svgHeight: Math.max(maxY, 500) }
  }, [data])

  function getAllNodes(node: TreeNode): TreeNode[] {
    return [node, ...node.children.flatMap(getAllNodes)]
  }

  useEffect(() => {
    if (!svgRef.current || !root) return
    const svg = select(svgRef.current)
    const g = svg.select<SVGGElement>('g.zoom-layer')
    const z = d3Zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 2])
      .on('zoom', (event) => {
        g.attr('transform', () => `translate(${event.transform.x},${event.transform.y}) scale(${event.transform.k})`)
      })
    svg.call(z)
    const iw = svgRef.current.clientWidth
    const ih = svgRef.current.clientHeight
    const tx = 40
    const ty = (ih - svgHeight) / 2
    svg.call(z.transform, zoomIdentity.translate(tx, Math.max(ty, 20)).scale(0.7))
  }, [root, svgWidth, svgHeight])

  const allNodes = root ? getAllNodes(root).filter(n => n.id !== '__root__') : []

  if (!root) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[13px] text-stone-gray">暂无世系数据 — 此典籍缺少父子/禅让/兄弟关系记录</p>
      </div>
    )
  }

  return (
    <div className="h-full w-full relative bg-white overflow-hidden">
      <svg ref={svgRef} className="w-full h-full" style={{ cursor: 'grab' }}>
        <defs>
          <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#5B8C5A" floodOpacity="0.4" />
          </filter>
        </defs>
        <g className="zoom-layer">
          {/* 连线 */}
          {links.map((link, i) => {
            const mx = (link.from.x + link.to.x) / 2
            const my = (link.from.y + link.to.y) / 2
            return (
              <g key={`link-${i}`}>
                <path
                  d={`M${link.from.x},${link.from.y} C${mx},${link.from.y} ${mx},${link.to.y} ${link.to.x},${link.to.y}`}
                  fill="none"
                  stroke="#d4c8b8"
                  strokeWidth={1.5}
                />
                {link.label && (
                  <text
                    x={mx - 10}
                    y={my - 6}
                    className="text-[9px] fill-stone-gray/70"
                    textAnchor="end"
                  >
                    {link.label}
                  </text>
                )}
              </g>
            )
          })}

          {/* 节点 */}
          {allNodes.map(node => {
            const color = GROUP_COLORS[node.group || 'other'] || '#8B8682'
            const isHovered = hoveredNode?.id === node.id
            return (
              <g
                key={node.id}
                transform={`translate(${node.x},${node.y})`}
                onMouseEnter={() => setHoveredNode(node)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => navigate(`/persons/${node.id}`)}
                className="cursor-pointer"
              >
                {/* 节点背景 */}
                <rect
                  x={0}
                  y={0}
                  width={NODE_W}
                  height={NODE_H}
                  rx={6}
                  fill={isHovered ? '#f0f7ed' : '#fafbf9'}
                  stroke={isHovered ? color : '#e0d8cc'}
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  filter={isHovered ? 'url(#glow)' : undefined}
                  className="transition-colors"
                />
                {/* 左侧颜色条 */}
                <rect x={0} y={0} width={4} height={NODE_H} rx={2} fill={color} />
                {/* 名称 */}
                <text
                  x={NODE_W / 2 + 2}
                  y={NODE_H / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`font-serif fill-ink ${node.name.length > 3 ? 'text-[10px]' : 'text-[12px]'}`}
                >
                  {node.name}
                </text>

                {/* Hover tooltip */}
                {isHovered && (
                  <g transform={`translate(${NODE_W + 8}, -4)`}>
                    <rect
                      x={0} y={0}
                      width={150}
                      height={48}
                      rx={4}
                      fill="white"
                      stroke="#e0d8cc"
                      strokeWidth={1}
                      filter="url(#glow)"
                    />
                    <text x={8} y={16} className="text-[11px] font-medium fill-ink">
                      {node.name}
                    </text>
                    {node.title && (
                      <text x={8} y={32} className="text-[10px] fill-stone-gray">
                        {node.title}
                      </text>
                    )}
                    <text x={8} y={node.title ? 44 : 36} className="text-[9px] fill-bamboo">
                      点击查看详情 →
                    </text>
                  </g>
                )}
              </g>
            )
          })}
        </g>
      </svg>

      <button
        className="absolute bottom-3 right-3 text-[10px] text-stone-gray bg-white/80 border border-border rounded px-2 py-1 hover:bg-bamboo-light/50"
        onClick={() => setMinimapVisible(!minimapVisible)}
      >
        图例
      </button>

      {minimapVisible && (
        <div className="absolute bottom-10 right-3 bg-white border border-border rounded-lg p-3 shadow-sm">
          <p className="text-[10px] font-medium text-stone-gray mb-2">图例</p>
          <div className="space-y-1.5">
            {Object.entries(GROUP_COLORS).map(([group, color]) => (
              <div key={group} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span className="text-[10px] text-ink">
                  {group === 'emperor' ? '帝王' : group === 'royal' ? '皇室' : group === 'official' ? '臣官' : group === 'enemy' ? '敌对' : '其他'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
