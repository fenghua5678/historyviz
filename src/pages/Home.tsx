import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import ContinueReading from '@/components/ContinueReading'
import { Skeleton } from '@/components/ui/skeleton'
import { BookOpen, Search, GraduationCap, Sparkles, Library } from 'lucide-react'

interface Stats {
  texts: number
  persons: number
  characters: number
}

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [daily, setDaily] = useState<{ date: string; textId: number; title: string; excerpt: string; interpretation: string } | null>(null)

  useEffect(() => {
    // 加载统计
    Promise.all([
      api.getTexts(),
      api.getPersons(),
      api.getDailyQuote(),
    ]).then(([texts, persons, dailyQuote]: [any[], any[], any]) => {
      setStats({
        texts: texts.length,
        persons: persons.length,
        characters: (() => {
          try { return JSON.parse(localStorage.getItem('historyviz_character_bank') || '[]').length }
          catch { return 0 }
        })(),
      })
      if (dailyQuote) setDaily(dailyQuote)
    }).catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="border-b border-border bg-white">
        <div className="max-w-4xl mx-auto px-8 py-20 text-center">
          <h1 className="text-6xl text-ink mb-4 tracking-widest font-brush">典籍·重光</h1>
          <p className="text-stone-gray text-sm mb-8">让每一部古籍都能被读懂</p>

          {/* 快捷入口 */}
          <div className="flex items-center justify-center gap-4">
            <Link to="/texts"
              className="flex items-center gap-2 px-6 py-3 bg-bamboo text-white text-sm font-medium rounded-full hover:bg-bamboo-deep transition-all shadow-sm hover:shadow-md">
              <Library className="w-4 h-4" />浏览典籍
            </Link>
            <Link to="/search"
              className="flex items-center gap-2 px-5 py-2.5 border border-border text-stone-gray text-sm rounded-full hover:text-ink hover:border-bamboo/30 transition-all bg-white">
              <Search className="w-4 h-4" />全文搜索
            </Link>
            <Link to="/study"
              className="flex items-center gap-2 px-5 py-2.5 border border-border text-stone-gray text-sm rounded-full hover:text-ink hover:border-bamboo/30 transition-all bg-white">
              <GraduationCap className="w-4 h-4" />生僻字学习
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8">
        {/* 统计卡片 */}
        <div className="py-10">
          {stats ? (
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-5 rounded-xl bg-white border border-border">
                <div className="text-3xl font-serif text-bamboo mb-1">{stats.texts}</div>
                <div className="text-[12px] text-stone-gray">藏经典籍</div>
              </div>
              <div className="text-center p-5 rounded-xl bg-white border border-border">
                <div className="text-3xl font-serif text-amber-600 mb-1">{stats.persons}</div>
                <div className="text-[12px] text-stone-gray">历史人物</div>
              </div>
              <div className="text-center p-5 rounded-xl bg-white border border-border">
                <div className="text-3xl font-serif text-vermillion mb-1">{stats.characters}</div>
                <div className="text-[12px] text-stone-gray">掌握生僻字</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-xl" />
              ))}
            </div>
          )}
        </div>

        {/* 每日一句 */}
        {daily && (
          <Link to={`/texts/${daily.textId}`}
            className="block mb-8 p-6 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white hover:shadow-md transition-all group">
            <div className="flex items-center gap-3 mb-3">
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-medium">
                <Sparkles className="w-3 h-3 inline mr-1" />每日一句
              </span>
              <span className="text-[11px] text-amber-600">《{daily.title}》</span>
            </div>
            <p className="text-[15px] leading-relaxed text-ink font-serif mb-3 font-medium">
              「{daily.excerpt}」
            </p>
            {daily.interpretation && (
              <p className="text-[13px] text-stone-gray leading-relaxed">{daily.interpretation}</p>
            )}
          </Link>
        )}

        {/* 继续阅读 */}
        <ContinueReading />

        {/* 底部说明 */}
        <div className="py-12 text-center">
          <p className="text-[11px] text-stone-gray/60">
            右下角绿色气泡可打开 AI 古籍助手，对话历史自动保存
          </p>
        </div>
      </div>
    </div>
  )
}
