import { useState, useEffect, useRef, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ChevronLeft, ArrowLeftRight, Plus, Minus, BookOpen } from 'lucide-react'
import { api } from '@/lib/api'
import { useScrollSync } from '@/hooks/useScrollSync'

interface TextOption { id: number; title: string; source: string | null }

export default function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const leftId = searchParams.get('left') ? parseInt(searchParams.get('left')!) : null
  const rightId = searchParams.get('right') ? parseInt(searchParams.get('right')!) : null

  const [texts, setTexts] = useState<TextOption[]>([])
  const [leftTitle, setLeftTitle] = useState('')
  const [rightTitle, setRightTitle] = useState('')
  const [leftContent, setLeftContent] = useState('')
  const [rightContent, setRightContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [fontSize, setFontSize] = useState(15)

  const leftRef = useRef<HTMLDivElement>(null)
  const rightRef = useRef<HTMLDivElement>(null)
  const leftVpRef = useRef<HTMLElement | null>(null)
  const rightVpRef = useRef<HTMLElement | null>(null)
  const { sync } = useScrollSync()

  const [leftContentReady, setLeftReady] = useState(false)
  const [rightContentReady, setRightReady] = useState(false)

  const [leftParas, setLeftParas] = useState<string[]>([])
  const [rightParas, setRightParas] = useState<string[]>([])
  const [hoveredPara, setHoveredPara] = useState<number | null>(null)

  useEffect(() => {
    if (leftRef.current) {
      const vp = leftRef.current.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
      if (vp) leftVpRef.current = vp
    }
    setLeftReady(true)
  }, [leftContent])

  useEffect(() => {
    if (rightRef.current) {
      const vp = rightRef.current.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
      if (vp) rightVpRef.current = vp
    }
    setRightReady(true)
  }, [rightContent])

  useEffect(() => {
    const lv = leftVpRef.current
    const rv = rightVpRef.current
    if (!lv || !rv) return

    function handleLeftScroll() { sync(lv!, rv!) }
    function handleRightScroll() { sync(rv!, lv!) }

    lv.addEventListener('scroll', handleLeftScroll, { passive: true })
    rv.addEventListener('scroll', handleRightScroll, { passive: true })
    return () => {
      lv.removeEventListener('scroll', handleLeftScroll)
      rv.removeEventListener('scroll', handleRightScroll)
    }
  }, [sync, leftContentReady, rightContentReady])

  useEffect(() => {
    api.getTexts().then(data => setTexts(data as TextOption[])).catch(() => {})
  }, [])

  useEffect(() => {
    if (leftId) {
      api.getText(leftId).then((t: any) => {
        setLeftTitle(t.title)
        setLeftContent(t.content)
        setLeftParas(t.content.split(/\n{2,}/).filter((p: string) => p.trim()))
      }).catch(() => {})
    }
  }, [leftId])

  useEffect(() => {
    if (rightId) {
      api.getText(rightId).then((t: any) => {
        setRightTitle(t.title)
        setRightContent(t.content)
        setRightParas(t.content.split(/\n{2,}/).filter((p: string) => p.trim()))
      }).catch(() => {})
    }
  }, [rightId])

  const setParam = (side: 'left' | 'right', id: string) => {
    const next = new URLSearchParams(searchParams)
    if (id) next.set(side, id); else next.delete(side)
    setSearchParams(next)
  }

  const swap = () => {
    const next = new URLSearchParams()
    if (rightId) next.set('left', rightId.toString())
    if (leftId) next.set('right', leftId.toString())
    setSearchParams(next)
  }

  const handleScroll = useCallback((side: 'left' | 'right') => {
    const sourceEl = side === 'left' ? leftRef.current : rightRef.current
    const targetEl = side === 'left' ? rightRef.current : leftRef.current
    if (!sourceEl || !targetEl) return
    const sourceVp = sourceEl.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
    const targetVp = targetEl.closest('[data-radix-scroll-area-viewport]') as HTMLElement | null
    if (sourceVp && targetVp) sync(sourceVp, targetVp)
  }, [sync])

  const maxParas = Math.max(leftParas.length, rightParas.length)

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-white px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/texts" className="text-stone-gray hover:text-ink transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-[200px]">
              <Select value={leftId?.toString() || ''} onValueChange={v => setParam('left', v)}>
                <SelectTrigger className="h-8 text-[12px] border-border">
                  <SelectValue placeholder="选择左侧典籍" />
                </SelectTrigger>
                <SelectContent>
                  {texts.filter(t => t.id !== rightId).map(t => (
                    <SelectItem key={t.id} value={t.id.toString()} className="text-[12px]">{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-stone-gray" onClick={swap} title="交换左右">
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </Button>
            <div className="w-[200px]">
              <Select value={rightId?.toString() || ''} onValueChange={v => setParam('right', v)}>
                <SelectTrigger className="h-8 text-[12px] border-border">
                  <SelectValue placeholder="选择右侧典籍" />
                </SelectTrigger>
                <SelectContent>
                  {texts.filter(t => t.id !== leftId).map(t => (
                    <SelectItem key={t.id} value={t.id.toString()} className="text-[12px]">{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => setFontSize(s => Math.max(12, s - 1))} className="text-stone-gray hover:text-ink" title="缩小字号">
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] text-stone-gray">{fontSize}px</span>
          <button onClick={() => setFontSize(s => Math.min(22, s + 1))} className="text-stone-gray hover:text-ink" title="放大字号">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* 左面板 */}
        <div className="flex-1 border-r border-border flex flex-col min-w-0">
          <div className="px-4 py-2 border-b border-border bg-warm-paper text-[11px] font-medium text-stone-gray tracking-wider shrink-0 flex items-center gap-2">
            <BookOpen className="w-3 h-3 text-bamboo" />
            {leftTitle || '未选择'}
          </div>
          <ScrollArea className="flex-1 min-h-0 bg-warm-paper">
            <div ref={leftRef} className="p-4" style={{ fontSize: `${fontSize}px`, lineHeight: 1.9 }}>
              {leftParas.length === 0 ? (
                <p className="text-stone-gray text-sm text-center py-12">请在上方选择典籍</p>
              ) : (
                Array.from({ length: maxParas }).map((_, i) => {
                  const leftPara = leftParas[i] || ''
                  return (
                    <div
                      key={i}
                      className={`flex items-start gap-2 py-1 px-2 rounded transition-colors ${hoveredPara === i ? 'bg-amber-50' : ''}`}
                      onMouseEnter={() => setHoveredPara(i)}
                      onMouseLeave={() => setHoveredPara(null)}
                    >
                      <span className="text-[10px] text-stone-gray/50 w-5 shrink-0 text-right select-none pt-0.5">{i + 1}</span>
                      <span className="flex-1 font-serif text-ink whitespace-pre-wrap">{leftPara || <span className="text-muted-foreground/20">—</span>}</span>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </div>

        <Separator orientation="vertical" className="h-auto" />

        {/* 右面板 */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-4 py-2 border-b border-border bg-warm-paper text-[11px] font-medium text-stone-gray tracking-wider shrink-0 flex items-center gap-2">
            <BookOpen className="w-3 h-3 text-amber-600" />
            {rightTitle || '未选择'}
          </div>
          <ScrollArea className="flex-1 min-h-0 bg-warm-paper">
            <div ref={rightRef} className="p-4" style={{ fontSize: `${fontSize}px`, lineHeight: 1.9 }}>
              {rightParas.length === 0 ? (
                <p className="text-stone-gray text-sm text-center py-12">请在上方选择典籍</p>
              ) : (
                Array.from({ length: maxParas }).map((_, i) => {
                  const rightPara = rightParas[i] || ''
                  return (
                    <div
                      key={i}
                      className={`flex items-start gap-2 py-1 px-2 rounded transition-colors ${hoveredPara === i ? 'bg-amber-50' : ''}`}
                      onMouseEnter={() => setHoveredPara(i)}
                      onMouseLeave={() => setHoveredPara(null)}
                    >
                      <span className="text-[10px] text-stone-gray/50 w-5 shrink-0 text-right select-none pt-0.5">{i + 1}</span>
                      <span className="flex-1 font-serif text-ink whitespace-pre-wrap">{rightPara || <span className="text-muted-foreground/20">—</span>}</span>
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
