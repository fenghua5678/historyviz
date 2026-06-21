import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { Toaster } from '@/components/ui/sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Languages, Network, Clock, ChevronLeft, Loader2, Sparkles, BookmarkPlus, GitBranch, BookOpen, Eye, EyeOff } from 'lucide-react'
import type { AnalysisResult, Person, Relation, HistoryEvent } from '@/types'
import RelationGraph from '@/components/RelationGraph'
import TimelineView from '@/components/TimelineView'
import GenealogyTree from '@/components/GenealogyTree'
import { toast } from 'sonner'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { useCharacterBank } from '@/hooks/useCharacterBank'
import { useAutoTranslate } from '@/hooks/useAutoTranslate'

const TABS = [
  { key: 'translation', label: '白话翻译', icon: Languages },
  { key: 'guide', label: '逐章导读', icon: BookOpen },
  { key: 'timeline', label: '事件时间线', icon: Clock },
  { key: 'graph', label: '关系图谱', icon: Network },
  { key: 'genealogy', label: '世系图', icon: GitBranch },
] as const

const TOPIC_KEYWORDS: Record<string, string[]> = {
  '仁': ['仁'], '义': ['义'], '礼': ['礼'], '智': ['智'],
  '信': ['信'], '孝': ['孝', '孝弟', '孝慈'], '学': ['学', '好学'],
  '政': ['政', '为政', '从政'], '道': ['道'], '德': ['德'],
  '君子': ['君子'], '小人': ['小人'],
}

type TabKey = typeof TABS[number]['key']

export default function TextDetailPage() {
  const { id } = useParams<{ id: string }>()
  const textId = parseInt(id || '1', 10)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const highlight = searchParams.get('highlight') || ''

  const [text, setText] = useState('')
  const [textTitle, setTextTitle] = useState('')
  const [textSource, setTextSource] = useState('')
  const [result, setResult] = useState<AnalysisResult>({ people: [], relations: [], events: [] })
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabKey>('translation')

  const [leftWidth, setLeftWidth] = useState(45)
  const isDragging = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const scrollContentRef = useRef<HTMLDivElement>(null)
  const scrollSavedRef = useRef(false)
  const [showOutline, setShowOutline] = useState(false)
  const [activePara, setActivePara] = useState(0)

  // 段落解析
  const paragraphs = useMemo(() => {
    if (!text) return []
    return text.split(/\n{2,}/).filter(p => p.trim())
  }, [text])

  const { save, get } = useReadingProgress()
  const { parseAndAdd } = useCharacterBank()
  const { translation, translating, annotating, handleTranslate, handleAnnotate } = useAutoTranslate(text, textId)

  // 逐章导读
  const [guide, setGuide] = useState('')
  const [guiding, setGuiding] = useState(false)
  const [guideDone, setGuideDone] = useState(false)

  const handleGuide = async () => {
    if (guiding || guideDone) return
    setGuiding(true)
    try {
      const res = await api.getGuide(text, textTitle)
      setGuide((res as any).result || '')
      setGuideDone(true)
    } catch (err) {
      toast.error('导读生成失败：' + (err as Error).message)
    } finally { setGuiding(false) }
  }

  // 背诵模式
  const [reciteMode, setReciteMode] = useState(false)
  const [verticalMode, setVerticalMode] = useState(false)

  // 主题标签
  // 经典类（无历史人物/事件数据）只显示翻译和导读
  const isHistorical = textSource.startsWith('史记')
  const visibleTabs = useMemo(() =>
    TABS.filter(t => isHistorical || t.key === 'translation' || t.key === 'guide'),
  [isHistorical])

  const topicTags = useMemo(() => {
    if (!text || isHistorical) return []
    return Object.entries(TOPIC_KEYWORDS)
      .filter(([, kws]) => kws.some(kw => text.includes(kw)))
      .map(([tag]) => tag)
  }, [text, isHistorical])

  // 高亮搜索关键词
  const highlightedText = useMemo(() => {
    if (!text || !highlight) return null
    const escaped = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return text.replace(new RegExp(`(${escaped})`, 'g'), '<mark class="bg-amber-200 text-ink rounded-sm px-0.5">$1</mark>')
  }, [text, highlight])

  // 高亮后自动滚动到第一个匹配
  useEffect(() => {
    if (!highlight || !text) return
    const timer = setTimeout(() => {
      const vp = scrollContentRef.current?.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
      const mark = vp?.querySelector('mark')
      if (mark && vp) {
        const offset = mark.getBoundingClientRect().top - vp.getBoundingClientRect().top + vp.scrollTop - 100
        vp.scrollTo({ top: offset, behavior: 'smooth' })
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [highlight, text])

  // 收藏生僻字
  const handleSaveCharacters = () => {
    if (!translation) return
    const annotMatch = translation.match(/字词注释：\n([\s\S]*)/)
    if (!annotMatch) { toast.info('暂无字词注释可供收藏'); return }
    const count = parseAndAdd(annotMatch[1], textTitle, textId)
    if (count > 0) toast.success(`已收藏 ${count} 个生僻字`)
    else toast.info('这些字已收藏过')
  }

  // 阅读进度：滚动保存
  const doScrollSave = useCallback((pct: number) => {
    if (pct > 0 && textTitle) save(textId, textTitle, pct)
  }, [textId, textTitle, save])

  useEffect(() => {
    const el = scrollContentRef.current
    if (!el) return
    const viewport = el.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
    if (!viewport) return
    let timer: ReturnType<typeof setTimeout>
    const onScroll = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const pct = Math.round(viewport.scrollTop / (viewport.scrollHeight - viewport.clientHeight) * 100)
        doScrollSave(pct)
      }, 300)
    }
    const onScrollPara = () => {
      if (paragraphs.length < 2) return
      const ratio = viewport.scrollTop / (viewport.scrollHeight - viewport.clientHeight)
      setActivePara(Math.floor(ratio * (paragraphs.length - 1)))
    }
    viewport.addEventListener('scroll', onScroll, { passive: true })
    viewport.addEventListener('scroll', onScrollPara, { passive: true })
    return () => { clearTimeout(timer); viewport.removeEventListener('scroll', onScroll); viewport.removeEventListener('scroll', onScrollPara) }
  }, [doScrollSave])

  // 阅读进度：提示跳转
  useEffect(() => {
    if (!textTitle || scrollSavedRef.current) return
    scrollSavedRef.current = true
    const progress = get(textId)
    if (progress && progress.scrollPercent > 5 && progress.scrollPercent < 95) {
      const toastId = toast(
        <div className="flex items-center gap-3">
          <span className="text-[13px]">上次读到 {progress.scrollPercent}%，是否继续？</span>
          <button className="text-[12px] font-medium text-bamboo hover:text-bamboo-deep underline shrink-0"
            onClick={() => {
              toast.dismiss(toastId)
              const vp = scrollContentRef.current?.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
              if (vp) vp.scrollTo({ top: (progress.scrollPercent / 100) * (vp.scrollHeight - vp.clientHeight), behavior: 'smooth' })
            }}>跳转</button>
          <button className="text-[12px] text-stone-gray hover:text-ink underline shrink-0"
            onClick={() => { toast.dismiss(toastId); save(textId, textTitle, 0) }}>重新开始</button>
        </div>,
        { duration: 8000 }
      )
    }
  }, [textTitle, textId, get, save])

  // 数据加载
  useEffect(() => {
    setLoading(true)
    api.getTextAnalysis(textId)
      .then((data: { text: { content: string; title: string; source: string | null }; persons: Person[]; relations: Relation[]; events: HistoryEvent[] }) => {
        setText(data.text.content)
        setTextTitle(data.text.title)
        setTextSource(data.text.source || '')
        setResult({ people: data.persons, relations: data.relations, events: data.events })
      })
      .catch((err: Error) => toast.error('加载失败：' + err.message))
      .finally(() => setLoading(false))
  }, [textId])

  // 分割条拖拽
  useEffect(() => {
    const mm = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      setLeftWidth(Math.min(Math.max(((e.clientX - rect.left) / (rect.width - 6)) * 100, 25), 65))
    }
    const mu = () => { isDragging.current = false }
    window.addEventListener('mousemove', mm)
    window.addEventListener('mouseup', mu)
    return () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu) }
  }, [])

  if (loading) return (
    <div className="h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-white px-6 py-3 flex items-center gap-4">
        <Skeleton className="w-4 h-4 rounded" />
        <Skeleton className="w-48 h-4" />
        <Skeleton className="w-16 h-5 rounded-full" />
        <div className="flex-1" />
        <Skeleton className="w-[280px] h-8 rounded-lg" />
        <Skeleton className="w-20 h-8 rounded" />
      </header>
      <div className="flex-1 flex">
        <div className="p-6 space-y-4" style={{ width: '45%' }}>
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-5/6 h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-4/6 h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-3/4 h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-5/6 h-4" />
        </div>
        <div className="w-px bg-border" />
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="w-3/4 h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-5/6 h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-2/3 h-4" />
          <Skeleton className="w-full h-4" />
          <Skeleton className="w-4/5 h-4" />
          <Skeleton className="w-full h-4" />
        </div>
      </div>
    </div>
  )

  return (
    <>
      <Toaster position="top-center" />
      <div className="h-screen flex flex-col bg-background">
        {/* 顶栏 */}
        <header className="shrink-0 border-b border-border bg-white px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/texts" className="text-stone-gray hover:text-ink transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-sm font-serif font-semibold text-ink">{textTitle}</h1>
              <p className="text-[10px] text-stone-gray">{text.length} 字</p>
            </div>
            {result.people.length > 0 && (
              <Badge variant="outline" className="text-[10px] border-bamboo/30 text-bamboo-deep bg-bamboo-light/50">
                {result.people.length} 人物
              </Badge>
            )}
          </div>

          {/* Tab 栏 */}
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-medium rounded-md transition-all ${
                    activeTab === tab.key ? 'bg-white text-bamboo shadow-sm' : 'text-stone-gray hover:text-ink'
                  }`}>
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          <Button size="sm" variant="ghost"
            className="text-[11px] text-stone-gray hover:text-bamboo gap-1"
            onClick={handleTranslate} disabled={translating}>
            {translating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            {translating ? '翻译中' : '重新翻译'}
          </Button>
        </header>

        {/* 正文区域 */}
        <div ref={containerRef} className="flex-1 flex overflow-hidden">
          <div className="min-w-0 flex flex-col" style={{ width: `${leftWidth}%` }}>
            <div className="px-5 py-2.5 border-b border-border bg-warm-paper shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-stone-gray tracking-wider">原文</span>
                  <button onClick={() => setVerticalMode(v => !v)}
                    className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${verticalMode ? 'bg-bamboo text-white' : 'bg-muted text-stone-gray hover:text-ink'}`}
                    title={verticalMode ? '切换横排' : '竖排阅读'}>
                    竖排
                  </button>
                  <button onClick={() => setReciteMode(v => !v)}
                    className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${reciteMode ? 'bg-amber-100 text-amber-700' : 'bg-muted text-stone-gray hover:text-ink'}`}
                    title={reciteMode ? '退出背诵' : '背诵模式'}>
                    {reciteMode ? <EyeOff className="w-3 h-3 inline mr-1" /> : <Eye className="w-3 h-3 inline mr-1" />}
                    {reciteMode ? '背诵中' : '背诵'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  {highlight && (
                    <span className="text-[10px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">高亮：「{highlight}」</span>
                  )}
                  {paragraphs.length > 8 && (
                    <button onClick={() => setShowOutline(v => !v)}
                      className={`text-[10px] px-2 py-0.5 rounded-full transition-colors ${showOutline ? 'bg-bamboo text-white' : 'bg-muted text-stone-gray hover:text-ink'}`}
                    >目录</button>
                  )}
                </div>
              </div>
              {topicTags.length > 0 && (
                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                  {topicTags.map(tag => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-bamboo-light/50 text-bamboo-deep border border-bamboo/20">{tag}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex-1 min-h-0 flex">
              {verticalMode ? (
                <div ref={scrollContentRef}
                  className={`flex-1 p-6 text-[15px] leading-loose font-serif text-ink whitespace-pre-wrap transition-all duration-300 vertical-text ${
                    reciteMode ? 'blur-sm select-none hover:blur-none' : ''}`}
                  dangerouslySetInnerHTML={highlightedText ? { __html: highlightedText } : undefined}
                  onClick={reciteMode ? () => setReciteMode(false) : undefined}>
                  {highlightedText ? undefined : text}
                </div>
              ) : (
                <ScrollArea className="flex-1 min-h-0 bg-warm-paper">
                  <div ref={scrollContentRef}
                    className={`p-6 text-[15px] leading-loose font-serif text-ink whitespace-pre-wrap transition-all duration-300 ${
                      reciteMode ? 'blur-sm select-none hover:blur-none' : ''}`}
                    dangerouslySetInnerHTML={highlightedText ? { __html: highlightedText } : undefined}
                    onClick={reciteMode ? () => setReciteMode(false) : undefined}
                    title={reciteMode ? '点击显示原文' : undefined}>
                    {highlightedText ? undefined : text}
                  </div>
                </ScrollArea>
              )}
              {showOutline && !verticalMode && paragraphs.length > 8 && (
                <div className="w-[120px] shrink-0 border-l border-border bg-white overflow-y-auto max-h-full">
                  <div className="px-2 py-2 text-[10px] font-medium text-stone-gray border-b border-border">段落</div>
                  <div className="py-1">
                    {paragraphs.map((p, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setActivePara(i)
                          const vp = scrollContentRef.current?.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
                          if (vp) {
                            const ratio = i / Math.max(paragraphs.length - 1, 1)
                            const target = ratio * (vp.scrollHeight - vp.clientHeight)
                            vp.scrollTo({ top: target, behavior: 'smooth' })
                          }
                        }}
                        className={`w-full text-left px-2.5 py-1.5 text-[11px] leading-tight transition-colors truncate block ${
                          i === activePara
                            ? 'text-bamboo bg-bamboo-light/30 font-medium'
                            : 'text-stone-gray hover:text-ink hover:bg-muted'
                        }`}
                      >
                        {i + 1}. {p.slice(0, 12)}{p.length > 12 ? '…' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div role="separator" aria-valuenow={leftWidth} aria-valuemin={25} aria-valuemax={65}
            className="w-1 cursor-col-resize shrink-0 hover:w-1.5 transition-all duration-150 flex items-center justify-center group bg-border"
            onMouseDown={(e) => { isDragging.current = true; e.preventDefault() }}>
            <div className="w-0.5 h-8 rounded-full bg-stone-gray/40 group-hover:bg-bamboo transition-colors" />
          </div>

          <div className="flex-1 flex flex-col min-w-0 bg-white">
            {activeTab === 'translation' && (
              <div className="flex-1 flex flex-col min-h-0 min-w-0">
                <div className="px-5 py-2.5 border-b border-border text-[11px] font-medium text-stone-gray tracking-wider shrink-0 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5" />白话翻译
                    {translating && <Loader2 className="w-3 h-3 animate-spin" />}
                    {annotating && <span className="text-[10px]">注释中...</span>}
                  </span>
                  {translation && !translating && (
                    <button onClick={handleSaveCharacters}
                      className="flex items-center gap-1 text-[10px] text-bamboo hover:text-bamboo-deep transition-colors">
                      <BookmarkPlus className="w-3 h-3" />收藏生僻字
                    </button>
                  )}
                </div>
                <ScrollArea className="flex-1 min-h-0">
                  <div className="p-6 text-[15px] leading-loose whitespace-pre-wrap font-serif">
                    {translating && !translation ? (
                      <div className="flex items-center gap-2 text-stone-gray"><Loader2 className="w-4 h-4 animate-spin" />正在自动翻译，请稍候...</div>
                    ) : translation ? translation : (
                      <span className="text-stone-gray">加载中...</span>
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
            {activeTab === 'timeline' && <div className="flex-1 min-h-0 overflow-hidden"><TimelineView events={result.events} people={result.people} /></div>}
            {activeTab === 'graph' && <div className="flex-1 min-h-0 overflow-hidden"><RelationGraph data={result} onSelectPerson={(pid) => navigate(`/persons/${pid}`)} /></div>}
            {activeTab === 'genealogy' && <div className="flex-1 min-h-0 overflow-hidden"><GenealogyTree data={result} /></div>}
            {activeTab === 'guide' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-6">
                {guide ? (
                  <div className="text-[15px] leading-loose font-serif text-ink whitespace-pre-wrap">{guide}</div>
                ) : guiding ? (
                  <div className="flex items-center gap-2 text-stone-gray"><Loader2 className="w-4 h-4 animate-spin" />正在生成导读...</div>
                ) : (
                  <div className="text-center py-16">
                    <BookOpen className="w-8 h-8 mx-auto mb-3 text-stone-gray/30" />
                    <p className="text-[14px] text-stone-gray mb-4">AI 逐章导读</p>
                    <p className="text-[12px] text-stone-gray/70 mb-6 leading-relaxed max-w-sm mx-auto">
                      生成此章的白话解读，包括核心思想、关键概念和历史背景
                    </p>
                    <button onClick={handleGuide}
                      className="px-4 py-2 bg-bamboo text-white text-[13px] rounded-full hover:bg-bamboo-deep transition-colors">
                      生成导读
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
