import { useState } from 'react'
import { useCharacterBank } from '@/hooks/useCharacterBank'
import CharacterCard from '@/components/CharacterCard'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LayoutGrid, List, GraduationCap, Trash2, ArrowRight, ArrowLeft, BookOpen, Sparkles, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { toast } from 'sonner'

type ViewMode = 'cards' | 'list'

export default function CharacterStudyPage() {
  const { getDueCards, markReviewed, getStats, getAll, remove, parseAndAdd, clearAll } = useCharacterBank()
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [cardIndex, setCardIndex] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [collecting, setCollecting] = useState(false)

  const dueCards = getDueCards(20)
  const allCards = getAll()
  const stats = getStats()

  const [collectProgress, setCollectProgress] = useState({ current: 0, total: 0 })

  const handleBatchCollect = async () => {
    setCollecting(true)
    try {
      const texts = await api.getTexts()
      const candidates = texts.slice(0, 10) // 前10部
      let totalAdded = 0
      setCollectProgress({ current: 0, total: candidates.length })

      for (let i = 0; i < candidates.length; i++) {
        setCollectProgress({ current: i + 1, total: candidates.length })
        try {
          // 先尝试从翻译缓存中获取（包含注解）
          const cached = await api.getCachedTranslation(candidates[i].id)
          if (cached?.content) {
            const annotMatch = cached.content.match(/字词注释：\n([\s\S]*)/)
            if (annotMatch) {
              totalAdded += parseAndAdd(annotMatch[1], candidates[i].title, candidates[i].id)
              if (totalAdded >= 50) break
              continue
            }
          }
          // 没缓存则调用注解 API
          const res = await api.annotate((await api.getText(candidates[i].id)).content)
          const result = (res.result || '').trim()
          if (result) {
            totalAdded += parseAndAdd(result, candidates[i].title, candidates[i].id)
            if (totalAdded >= 50) break
          }
        } catch {
          // 跳过失败文本
        }
      }

      if (totalAdded > 0) {
        toast.success(`已收录 ${totalAdded} 个生僻字`)
        setRefreshKey(k => k + 1)
      } else {
        toast.info('未找到可供收录的生僻字')
      }
    } catch (err) {
      toast.error('收录失败：' + (err as Error).message)
    } finally {
      setCollecting(false)
    }
  }

  const currentCard = dueCards[cardIndex]

  function handleRate(difficulty: 1 | 2 | 3) {
    if (!currentCard) return
    markReviewed(currentCard.character, difficulty)
    setRefreshKey(k => k + 1)
    if (cardIndex < dueCards.length - 1) {
      setTimeout(() => setCardIndex(i => i + 1), 200)
    }
  }

  if (allCards.length === 0) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="max-w-md text-center px-8">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-bamboo-light/60 flex items-center justify-center">
            <GraduationCap className="w-8 h-8 text-bamboo/50" />
          </div>
          <h1 className="text-xl font-serif text-ink mb-3">生僻字学习</h1>
          <p className="text-[14px] text-stone-gray mb-6">还没有收录任何生僻字</p>

          {collecting ? (
            <div className="mb-6">
              <div className="flex items-center justify-center gap-2 text-[13px] text-stone-gray mb-3">
                <Loader2 className="w-4 h-4 animate-spin" />
                正在收录：{collectProgress.current}/{collectProgress.total}
              </div>
              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-bamboo rounded-full transition-all duration-300"
                  style={{ width: `${collectProgress.total > 0 ? (collectProgress.current / collectProgress.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <button
                onClick={handleBatchCollect}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-bamboo text-white text-[13px] font-medium rounded-full hover:bg-bamboo-deep transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                一键收录生僻字
              </button>
              <Link
                to="/texts"
                className="text-[12px] text-stone-gray hover:text-ink transition-colors"
              >
                或先浏览典籍列表
              </Link>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-serif text-ink mb-1">生僻字学习</h1>
          <p className="text-[13px] text-stone-gray">
            共收录 {stats.total} 字，复习 {stats.reviewed} 次，掌握 {stats.mastered} 字
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ToggleGroup type="single" value={viewMode} onValueChange={(v) => v && setViewMode(v as ViewMode)}>
            <ToggleGroupItem value="cards" className="h-8 px-3 text-[12px] gap-1">
              <LayoutGrid className="w-3.5 h-3.5" /> 闪卡
            </ToggleGroupItem>
            <ToggleGroupItem value="list" className="h-8 px-3 text-[12px] gap-1">
              <List className="w-3.5 h-3.5" /> 列表
            </ToggleGroupItem>
          </ToggleGroup>
          <button
            onClick={() => { if (confirm('清空所有生僻字后需重新收录，确定？')) { clearAll(); setRefreshKey(k => k + 1) } }}
            className="text-[11px] text-stone-gray hover:text-vermillion transition-colors"
          >
            清空
          </button>
        </div>
      </div>

      {viewMode === 'cards' && (
        <div className="flex flex-col items-center">
          {dueCards.length === 0 ? (
            <div className="py-16 text-center">
              <GraduationCap className="w-8 h-8 mx-auto mb-3 text-stone-gray/40" />
              <p className="text-[14px] text-stone-gray">所有生僻字已复习完毕</p>
              <p className="text-[12px] text-stone-gray/70 mt-1">新添加的字会出现在这里</p>
            </div>
          ) : (
            <>
              <div className="text-[12px] text-stone-gray mb-4">
                第 {cardIndex + 1} / {dueCards.length} 字
              </div>
              {currentCard && <CharacterCard entry={currentCard} onRate={handleRate} />}
              <div className="flex gap-2 mt-6">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[12px]"
                  disabled={cardIndex === 0}
                  onClick={() => setCardIndex(i => Math.max(0, i - 1))}
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1" /> 上一个
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-[12px]"
                  disabled={cardIndex >= dueCards.length - 1}
                  onClick={() => setCardIndex(i => i + 1)}
                >
                  下一个 <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="border border-border rounded-lg overflow-x-auto bg-white">
          <Table className="table-fixed w-full min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px] text-[12px]">字词</TableHead>
                <TableHead className="w-[120px] text-[12px]">拼音</TableHead>
                <TableHead className="text-[12px]">释义</TableHead>
                <TableHead className="w-[120px] text-[12px]">来源</TableHead>
                <TableHead className="w-[60px] text-[12px] text-right">复习</TableHead>
                <TableHead className="w-[40px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {getAll().map(e => (
                <TableRow key={e.character + e.sourceTextId}>
                  <TableCell className="text-[16px] font-serif font-medium text-ink">{e.character}</TableCell>
                  <TableCell className="text-[12px] text-stone-gray">{e.pinyin}</TableCell>
                  <TableCell className="text-[12px] text-ink">{e.meaning}</TableCell>
                  <TableCell className="text-[11px] text-stone-gray">{e.sourceText}</TableCell>
                  <TableCell className="text-[11px] text-stone-gray text-right">{e.reviewCount}</TableCell>
                  <TableCell>
                    <button onClick={() => { remove(e.character); setRefreshKey(k => k + 1) }} className="text-stone-gray/40 hover:text-vermillion transition-colors">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
